#!/usr/bin/env python3
"""Serve GreenLesson and its cached Open-Meteo air quality feed."""

from __future__ import annotations

import copy
import json
import math
import os
import re
import socket
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlencode, urlsplit


ROOT = Path(__file__).resolve().parent
AIR_QUALITY_ENDPOINT = "https://air-quality-api.open-meteo.com/v1/air-quality"
AIR_QUALITY_TIMEOUT_SECONDS = 10
AIR_QUALITY_MAX_BODY_BYTES = 128 * 1024
AIR_QUALITY_CACHE_SECONDS = 15 * 60
AIR_QUALITY_RETRY_SECONDS = 60
AIR_QUALITY_STALE_MAX_SECONDS = 48 * 60 * 60
AIR_QUALITY_MAX_AGE_SECONDS = 48 * 60 * 60
AIR_QUALITY_MAX_FUTURE_SECONDS = 2 * 60 * 60
AIR_QUALITY_CURRENT_FIELDS = ("us_aqi", "pm2_5", "pm10", "nitrogen_dioxide")
AIR_QUALITY_HOURLY_FIELD = "us_aqi"
AIR_QUALITY_PAST_HOURS = 12
AIR_QUALITY_FUTURE_HOURS = 12
# Open-Meteo counts the current hour as the first forecast hour.
AIR_QUALITY_FORECAST_HOURS = AIR_QUALITY_FUTURE_HOURS + 1
AIR_QUALITY_HOURLY_POINT_COUNT = AIR_QUALITY_PAST_HOURS + AIR_QUALITY_FORECAST_HOURS
AIR_QUALITY_CITIES_PATH = ROOT / "assets" / "data" / "air-quality-cities.json"
AIR_QUALITY_TOP_LIMIT = 5
_AIR_QUALITY_CACHE_LOCK = threading.Lock()
_AIR_QUALITY_FETCH_LOCK = threading.Lock()
_AIR_QUALITY_CACHE_PAYLOAD: dict[str, Any] | None = None
_AIR_QUALITY_CACHE_EXPIRES_AT = 0.0
_AIR_QUALITY_CACHE_STORED_AT = 0.0

class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message


def _load_air_quality_cities(path: Path) -> tuple[str, tuple[dict[str, Any], ...]]:
    """Load and strictly validate the shared Vietnam city coverage config."""
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise RuntimeError("Không đọc được cấu hình thành phố chất lượng không khí.") from error

    if not isinstance(data, dict):
        raise RuntimeError("Cấu hình thành phố chất lượng không khí không hợp lệ.")
    scope = data.get("scope")
    raw_cities = data.get("cities")
    if not isinstance(scope, str) or not scope.strip() or len(scope.strip()) > 200:
        raise RuntimeError("Phạm vi theo dõi chất lượng không khí không hợp lệ.")
    if (
        not isinstance(raw_cities, list)
        or len(raw_cities) < AIR_QUALITY_TOP_LIMIT
        or len(raw_cities) > 100
    ):
        raise RuntimeError("Danh sách thành phố chất lượng không khí không hợp lệ.")

    cities: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    seen_names: set[str] = set()
    seen_coordinates: set[tuple[float, float]] = set()
    for raw_city in raw_cities:
        if not isinstance(raw_city, dict):
            raise RuntimeError("Một thành phố trong cấu hình không hợp lệ.")
        city_id = raw_city.get("id")
        name = raw_city.get("name")
        latitude = raw_city.get("latitude")
        longitude = raw_city.get("longitude")
        if not isinstance(city_id, str) or not re.fullmatch(r"[a-z0-9-]{1,80}", city_id):
            raise RuntimeError("Mã thành phố trong cấu hình không hợp lệ.")
        if not isinstance(name, str) or not name.strip() or len(name.strip()) > 100:
            raise RuntimeError("Tên thành phố trong cấu hình không hợp lệ.")
        if (
            isinstance(latitude, bool)
            or not isinstance(latitude, (int, float))
            or isinstance(longitude, bool)
            or not isinstance(longitude, (int, float))
        ):
            raise RuntimeError("Tọa độ thành phố trong cấu hình không hợp lệ.")
        latitude = float(latitude)
        longitude = float(longitude)
        if (
            not math.isfinite(latitude)
            or not math.isfinite(longitude)
            or not 8.0 <= latitude <= 24.5
            or not 102.0 <= longitude <= 110.5
        ):
            raise RuntimeError("Tọa độ thành phố nằm ngoài phạm vi Việt Nam.")

        normalized_name = name.strip()
        name_key = normalized_name.casefold()
        coordinate_key = (round(latitude, 5), round(longitude, 5))
        if city_id in seen_ids or name_key in seen_names or coordinate_key in seen_coordinates:
            raise RuntimeError("Danh sách thành phố có mục trùng lặp.")
        seen_ids.add(city_id)
        seen_names.add(name_key)
        seen_coordinates.add(coordinate_key)
        cities.append(
            {
                "id": city_id,
                "name": normalized_name,
                "latitude": latitude,
                "longitude": longitude,
            }
        )

    return scope.strip(), tuple(cities)


AIR_QUALITY_SCOPE, AIR_QUALITY_CITIES = _load_air_quality_cities(AIR_QUALITY_CITIES_PATH)


def load_dotenv(path: Path) -> None:
    """Load a small, local .env file without replacing exported variables."""
    if not path.is_file():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[7:].lstrip()
        if "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", key):
            continue
        if len(value) >= 2 and value[0] == value[-1] and value[0] in {"'", '"'}:
            value = value[1:-1]
        os.environ.setdefault(key, value)


def build_air_quality_url() -> str:
    """Build the fixed, allowlisted Open-Meteo request used by the server."""
    query = urlencode(
        {
            "latitude": ",".join(str(city["latitude"]) for city in AIR_QUALITY_CITIES),
            "longitude": ",".join(str(city["longitude"]) for city in AIR_QUALITY_CITIES),
            "current": ",".join(AIR_QUALITY_CURRENT_FIELDS),
            "hourly": AIR_QUALITY_HOURLY_FIELD,
            "past_hours": AIR_QUALITY_PAST_HOURS,
            "forecast_hours": AIR_QUALITY_FORECAST_HOURS,
            "domains": "cams_global",
            "timeformat": "unixtime",
            "timezone": "GMT",
        },
        safe=",",
    )
    return f"{AIR_QUALITY_ENDPOINT}?{query}"


def _utc_iso(value: datetime) -> str:
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def _air_quality_number(value: Any, field: str, minimum: float, maximum: float) -> int | float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ApiError(
            HTTPStatus.BAD_GATEWAY,
            "air_quality_invalid_response",
            f"Nguồn dữ liệu không khí thiếu trường {field} hợp lệ.",
        )
    number = float(value)
    if not math.isfinite(number) or not minimum <= number <= maximum:
        raise ApiError(
            HTTPStatus.BAD_GATEWAY,
            "air_quality_invalid_response",
            f"Nguồn dữ liệu không khí trả trường {field} ngoài phạm vi hợp lệ.",
        )
    return int(number) if number.is_integer() else number


def _parse_air_quality_hourly(
    result: dict[str, Any], recorded_timestamp: int | float
) -> list[dict[str, Any]]:
    """Validate 12 past hours, the current hour, and 12 future US AQI values."""
    hourly = result.get("hourly")
    if not isinstance(hourly, dict):
        raise ApiError(
            HTTPStatus.BAD_GATEWAY,
            "air_quality_invalid_response",
            "Nguồn dữ liệu không khí thiếu chuỗi AQI theo giờ.",
        )

    raw_times = hourly.get("time")
    raw_values = hourly.get(AIR_QUALITY_HOURLY_FIELD)
    if (
        not isinstance(raw_times, list)
        or not isinstance(raw_values, list)
        or len(raw_times) != AIR_QUALITY_HOURLY_POINT_COUNT
        or len(raw_values) != AIR_QUALITY_HOURLY_POINT_COUNT
    ):
        raise ApiError(
            HTTPStatus.BAD_GATEWAY,
            "air_quality_invalid_response",
            "Nguồn dữ liệu không khí trả chuỗi AQI theo giờ không hợp lệ.",
        )

    current_hour = math.floor(float(recorded_timestamp) / 3600) * 3600
    expected_start = current_hour - AIR_QUALITY_PAST_HOURS * 3600
    points: list[dict[str, Any]] = []
    valid_value_count = 0
    for index, (raw_time, raw_value) in enumerate(zip(raw_times, raw_values)):
        timestamp = _air_quality_number(
            raw_time, "hourly.time", 946_684_800.0, 4_102_444_800.0
        )
        if timestamp != expected_start + index * 3600:
            raise ApiError(
                HTTPStatus.BAD_GATEWAY,
                "air_quality_invalid_response",
                "Nguồn dữ liệu không khí trả mốc giờ không liên tục.",
            )
        if raw_value is None:
            aqi = None
        else:
            aqi = _air_quality_number(raw_value, "hourly.us_aqi", 0.0, 1_000.0)
            valid_value_count += 1
        period = "past" if index < AIR_QUALITY_PAST_HOURS else "forecast"
        if index == AIR_QUALITY_PAST_HOURS:
            period = "current"
        points.append(
            {
                "recordedAt": _utc_iso(datetime.fromtimestamp(timestamp, timezone.utc)),
                "aqi": aqi,
                "period": period,
            }
        )

    if valid_value_count == 0:
        raise ApiError(
            HTTPStatus.BAD_GATEWAY,
            "air_quality_invalid_response",
            "Nguồn dữ liệu không khí chưa có giá trị AQI theo giờ.",
        )
    return points


def parse_air_quality_response(
    data: Any,
    *,
    fetched_at: datetime | None = None,
) -> dict[str, Any]:
    """Validate and map one multi-coordinate Open-Meteo response."""
    fetched_at = fetched_at or datetime.now(timezone.utc)
    if fetched_at.tzinfo is None:
        fetched_at = fetched_at.replace(tzinfo=timezone.utc)
    fetched_at = fetched_at.astimezone(timezone.utc)

    if not isinstance(data, list) or len(data) != len(AIR_QUALITY_CITIES):
        raise ApiError(
            HTTPStatus.BAD_GATEWAY,
            "air_quality_invalid_response",
            "Nguồn dữ liệu không khí trả về số thành phố không hợp lệ.",
        )

    now_timestamp = fetched_at.timestamp()
    items: list[dict[str, Any]] = []
    field_specs = (
        ("us_aqi", "aqi", 0.0, 1_000.0),
        ("pm2_5", "pm25", 0.0, 2_000.0),
        ("pm10", "pm10", 0.0, 3_000.0),
        ("nitrogen_dioxide", "no2", 0.0, 2_000.0),
    )

    for city, result in zip(AIR_QUALITY_CITIES, data):
        try:
            if not isinstance(result, dict) or not isinstance(result.get("current"), dict):
                raise ApiError(
                    HTTPStatus.BAD_GATEWAY,
                    "air_quality_invalid_response",
                    "Nguồn dữ liệu không khí trả về cấu trúc không hợp lệ.",
                )
            current = result["current"]
            recorded_timestamp = _air_quality_number(
                current.get("time"), "time", 946_684_800.0, 4_102_444_800.0
            )
            if (
                recorded_timestamp < now_timestamp - AIR_QUALITY_MAX_AGE_SECONDS
                or recorded_timestamp > now_timestamp + AIR_QUALITY_MAX_FUTURE_SECONDS
            ):
                raise ApiError(
                    HTTPStatus.BAD_GATEWAY,
                    "air_quality_invalid_response",
                    "Nguồn dữ liệu không khí trả về thời điểm mô hình không hợp lệ.",
                )

            item: dict[str, Any] = {
                "id": city["id"],
                "sensor": city["name"],
                "location": "Việt Nam",
                "recordedAt": _utc_iso(datetime.fromtimestamp(recorded_timestamp, timezone.utc)),
                "hourly": _parse_air_quality_hourly(result, recorded_timestamp),
            }
            for upstream_field, output_field, minimum, maximum in field_specs:
                item[output_field] = _air_quality_number(
                    current.get(upstream_field), upstream_field, minimum, maximum
                )
            items.append(item)
        except ApiError:
            # One bad city must not discard the remaining nationwide ranking.
            continue

    valid_city_count = len(items)
    if valid_city_count < AIR_QUALITY_TOP_LIMIT:
        raise ApiError(
            HTTPStatus.BAD_GATEWAY,
            "air_quality_invalid_response",
            "Nguồn dữ liệu không khí chưa có đủ năm thành phố hợp lệ.",
        )

    ranked_items = sorted(
        items,
        key=lambda item: (-float(item["aqi"]), str(item["sensor"]).casefold()),
    )[:AIR_QUALITY_TOP_LIMIT]
    for rank, item in enumerate(ranked_items, start=1):
        item["rank"] = rank

    return {
        "items": ranked_items,
        "meta": {
            "source": "Open-Meteo",
            "provider": "CAMS Global",
            "standard": "US AQI",
            "modelled": True,
            "isStale": False,
            "fetchedAt": _utc_iso(fetched_at),
            "refreshAfterSeconds": AIR_QUALITY_CACHE_SECONDS,
            "scope": AIR_QUALITY_SCOPE,
            "coverageCount": len(AIR_QUALITY_CITIES),
            "validCityCount": valid_city_count,
            "displayCount": AIR_QUALITY_TOP_LIMIT,
            "rankingMetric": "US AQI",
            "hourlyPastHours": AIR_QUALITY_PAST_HOURS,
            "hourlyFutureHours": AIR_QUALITY_FUTURE_HOURS,
            "hourlyPointCount": AIR_QUALITY_HOURLY_POINT_COUNT,
        },
    }


def request_air_quality(*, opener: Any = None) -> Any:
    request = urllib.request.Request(
        build_air_quality_url(),
        headers={"Accept": "application/json", "User-Agent": "GreenLesson/1.0"},
        method="GET",
    )
    open_request = opener or urllib.request.urlopen
    try:
        with open_request(request, timeout=AIR_QUALITY_TIMEOUT_SECONDS) as response:
            raw = response.read(AIR_QUALITY_MAX_BODY_BYTES + 1)
    except urllib.error.HTTPError as error:
        raise ApiError(
            HTTPStatus.BAD_GATEWAY,
            "air_quality_upstream_error",
            "Nguồn dữ liệu không khí tạm thời không phản hồi.",
        ) from error
    except (TimeoutError, socket.timeout) as error:
        raise ApiError(
            HTTPStatus.GATEWAY_TIMEOUT,
            "air_quality_timeout",
            "Nguồn dữ liệu không khí phản hồi quá chậm.",
        ) from error
    except urllib.error.URLError as error:
        if isinstance(error.reason, (TimeoutError, socket.timeout)):
            raise ApiError(
                HTTPStatus.GATEWAY_TIMEOUT,
                "air_quality_timeout",
                "Nguồn dữ liệu không khí phản hồi quá chậm.",
            ) from error
        raise ApiError(
            HTTPStatus.BAD_GATEWAY,
            "air_quality_unreachable",
            "Không thể kết nối tới nguồn dữ liệu không khí.",
        ) from error

    if len(raw) > AIR_QUALITY_MAX_BODY_BYTES:
        raise ApiError(
            HTTPStatus.BAD_GATEWAY,
            "air_quality_response_too_large",
            "Nguồn dữ liệu không khí trả về nội dung quá lớn.",
        )
    try:
        return json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise ApiError(
            HTTPStatus.BAD_GATEWAY,
            "air_quality_invalid_response",
            "Nguồn dữ liệu không khí trả về JSON không hợp lệ.",
        ) from error


def get_air_quality_payload(
    *,
    opener: Any = None,
    clock: Any = None,
    fetched_at: datetime | None = None,
) -> dict[str, Any]:
    """Return fresh cached air quality data, or the last good data as stale."""
    global _AIR_QUALITY_CACHE_PAYLOAD, _AIR_QUALITY_CACHE_EXPIRES_AT
    global _AIR_QUALITY_CACHE_STORED_AT

    monotonic = clock or time.monotonic
    now = float(monotonic())
    with _AIR_QUALITY_CACHE_LOCK:
        if (
            _AIR_QUALITY_CACHE_PAYLOAD is not None
            and now < _AIR_QUALITY_CACHE_EXPIRES_AT
            and now - _AIR_QUALITY_CACHE_STORED_AT <= AIR_QUALITY_STALE_MAX_SECONDS
        ):
            return copy.deepcopy(_AIR_QUALITY_CACHE_PAYLOAD)

    # Only one request refreshes the upstream cache at a time. The cache lock is
    # deliberately released during network I/O so unrelated readers are not
    # blocked from inspecting cache state.
    with _AIR_QUALITY_FETCH_LOCK:
        now = float(monotonic())
        with _AIR_QUALITY_CACHE_LOCK:
            if (
                _AIR_QUALITY_CACHE_PAYLOAD is not None
                and now < _AIR_QUALITY_CACHE_EXPIRES_AT
                and now - _AIR_QUALITY_CACHE_STORED_AT <= AIR_QUALITY_STALE_MAX_SECONDS
            ):
                return copy.deepcopy(_AIR_QUALITY_CACHE_PAYLOAD)

        try:
            upstream_data = request_air_quality(opener=opener)
            payload = parse_air_quality_response(upstream_data, fetched_at=fetched_at)
        except ApiError:
            with _AIR_QUALITY_CACHE_LOCK:
                cache_age = now - _AIR_QUALITY_CACHE_STORED_AT
                if (
                    _AIR_QUALITY_CACHE_PAYLOAD is None
                    or cache_age > AIR_QUALITY_STALE_MAX_SECONDS
                ):
                    raise
                _AIR_QUALITY_CACHE_PAYLOAD["meta"]["isStale"] = True
                _AIR_QUALITY_CACHE_PAYLOAD["meta"]["warning"] = (
                    "Nguồn đang gián đoạn; đây là lần đồng bộ thành công gần nhất."
                )
                _AIR_QUALITY_CACHE_PAYLOAD["meta"]["refreshAfterSeconds"] = (
                    AIR_QUALITY_RETRY_SECONDS
                )
                _AIR_QUALITY_CACHE_EXPIRES_AT = now + AIR_QUALITY_RETRY_SECONDS
                return copy.deepcopy(_AIR_QUALITY_CACHE_PAYLOAD)

        with _AIR_QUALITY_CACHE_LOCK:
            _AIR_QUALITY_CACHE_PAYLOAD = payload
            _AIR_QUALITY_CACHE_STORED_AT = now
            _AIR_QUALITY_CACHE_EXPIRES_AT = now + AIR_QUALITY_CACHE_SECONDS
            return copy.deepcopy(payload)


class GreenLessonHandler(SimpleHTTPRequestHandler):
    server_version = "GreenLesson"
    sys_version = ""

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        super().end_headers()

    def _send_json(self, status: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_api_error(self, error: ApiError) -> None:
        self._send_json(error.status, {"error": {"code": error.code, "message": error.message}})

    def _is_public_path(self) -> bool:
        path = unquote(urlsplit(self.path).path)
        if "\\" in path or any(
            part in {"..", "."} or part.startswith(".") for part in path.split("/") if part
        ):
            return False
        if path in {"/", "/index.html"}:
            return True
        if path.endswith("/"):
            return False
        return path.startswith(("/css/", "/js/", "/assets/", "/pages/"))

    def do_GET(self) -> None:
        path = urlsplit(self.path).path
        if path == "/api/air-quality":
            try:
                self._send_json(HTTPStatus.OK, get_air_quality_payload())
            except ApiError as error:
                self._send_api_error(error)
            return
        if not self._is_public_path():
            self.send_error(HTTPStatus.NOT_FOUND)
            return
        super().do_GET()

    def do_HEAD(self) -> None:
        if not self._is_public_path():
            self.send_error(HTTPStatus.NOT_FOUND)
            return
        super().do_HEAD()

def parse_port(value: str) -> int:
    try:
        port = int(value)
    except ValueError:
        return 4173
    return port if 1 <= port <= 65535 else 4173


def main() -> None:
    load_dotenv(ROOT / ".env")
    host = os.environ.get("GREENLESSON_HOST", "127.0.0.1").strip() or "127.0.0.1"
    port = parse_port(os.environ.get("GREENLESSON_PORT", "4173"))
    handler = partial(GreenLessonHandler, directory=str(ROOT))
    server = ThreadingHTTPServer((host, port), handler)
    print(f"GreenLesson đang chạy tại http://{host}:{port}/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nĐã dừng GreenLesson.", flush=True)
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
