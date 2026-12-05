import json
import os
import unittest
import urllib.error
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

import server


class FakeResponse:
    def __init__(self, payload):
        self.payload = json.dumps(payload, ensure_ascii=False).encode("utf-8")

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        return False

    def read(self, _limit):
        return self.payload


def air_quality_response(recorded_at):
    return [
        {
            "current": {
                "time": recorded_at,
                "us_aqi": 72 + index,
                "pm2_5": 18.5 + index,
                "pm10": 31.2 + index,
                "nitrogen_dioxide": 14.8 + index,
            },
            "hourly": {
                "time": [
                    recorded_at - server.AIR_QUALITY_PAST_HOURS * 3600 + hour * 3600
                    for hour in range(server.AIR_QUALITY_HOURLY_POINT_COUNT)
                ],
                "us_aqi": [60 + index + hour for hour in range(server.AIR_QUALITY_HOURLY_POINT_COUNT)],
            },
        }
        for index, _city in enumerate(server.AIR_QUALITY_CITIES)
    ]


class ServerTests(unittest.TestCase):
    def setUp(self):
        with server._AIR_QUALITY_CACHE_LOCK:
            server._AIR_QUALITY_CACHE_PAYLOAD = None
            server._AIR_QUALITY_CACHE_EXPIRES_AT = 0.0
            server._AIR_QUALITY_CACHE_STORED_AT = 0.0

    def test_validate_chat_request(self):
        message, history = server.validate_chat_request(
            {
                "message": " AQI là gì? ",
                "history": [
                    {"role": "user", "text": "Xin chào"},
                    {"role": "model", "text": "Chào bạn"},
                ],
            }
        )
        self.assertEqual(message, "AQI là gì?")
        self.assertEqual(len(history), 2)

    def test_validate_chat_request_rejects_invalid_role(self):
        with self.assertRaises(server.ApiError) as context:
            server.validate_chat_request(
                {"message": "test", "history": [{"role": "admin", "text": "x"}]}
            )
        self.assertEqual(context.exception.code, "invalid_history")

    def test_build_payload_uses_stateless_interactions_api_shape(self):
        payload = server.build_gemini_payload(
            "Xử lý pin thế nào?",
            [{"role": "user", "text": "Xin chào"}],
            "gemini-test",
            "Dữ liệu demo",
        )
        self.assertEqual(payload["model"], "gemini-test")
        self.assertFalse(payload["store"])
        self.assertFalse(payload["stream"])
        self.assertIn("Xử lý pin thế nào?", payload["input"])
        self.assertIn("Dữ liệu demo", payload["system_instruction"])

    def test_extract_gemini_text(self):
        reply = server.extract_gemini_text(
            {
                "steps": [
                    {"type": "thought", "content": []},
                    {
                        "type": "model_output",
                        "content": [{"type": "text", "text": "  Câu trả lời xanh.  "}],
                    },
                ]
            }
        )
        self.assertEqual(reply, "Câu trả lời xanh.")

    def test_request_gemini_keeps_key_in_header(self):
        captured = {}

        def fake_open(request, timeout):
            captured["request"] = request
            captured["timeout"] = timeout
            return FakeResponse(
                {
                    "steps": [
                        {
                            "type": "model_output",
                            "content": [{"type": "text", "text": "Đã rõ."}],
                        }
                    ]
                }
            )

        reply = server.request_gemini(
            "AQI là gì?", [], "secret-test-key", "gemini-test", opener=fake_open
        )
        request = captured["request"]
        self.assertEqual(reply, "Đã rõ.")
        self.assertEqual(request.get_header("X-goog-api-key"), "secret-test-key")
        self.assertNotIn("secret-test-key", request.full_url)
        self.assertEqual(captured["timeout"], server.GEMINI_TIMEOUT_SECONDS)

    def test_missing_key_is_reported_without_network(self):
        with self.assertRaises(server.ApiError) as context:
            server.request_gemini("Xin chào", [], "", "gemini-test")
        self.assertEqual(context.exception.code, "gemini_not_configured")

    def test_load_dotenv_does_not_override_exported_value(self):
        with TemporaryDirectory() as directory:
            env_path = Path(directory) / ".env"
            env_path.write_text("TEST_GREENLESSON_ENV=from-file\n", encoding="utf-8")
            with patch.dict(os.environ, {"TEST_GREENLESSON_ENV": "from-shell"}, clear=False):
                server.load_dotenv(env_path)
                self.assertEqual(os.environ["TEST_GREENLESSON_ENV"], "from-shell")

    def test_air_quality_city_config_is_unique_and_sane(self):
        self.assertGreaterEqual(len(server.AIR_QUALITY_CITIES), server.AIR_QUALITY_TOP_LIMIT)
        self.assertEqual(
            len({city["id"] for city in server.AIR_QUALITY_CITIES}),
            len(server.AIR_QUALITY_CITIES),
        )
        self.assertEqual(
            len({city["name"].casefold() for city in server.AIR_QUALITY_CITIES}),
            len(server.AIR_QUALITY_CITIES),
        )
        for city in server.AIR_QUALITY_CITIES:
            self.assertGreaterEqual(city["latitude"], 8.0)
            self.assertLessEqual(city["latitude"], 24.5)
            self.assertGreaterEqual(city["longitude"], 102.0)
            self.assertLessEqual(city["longitude"], 110.5)

    def test_public_path_allows_pages_and_blocks_private_files(self):
        handler = object.__new__(server.GreenLessonHandler)

        handler.path = "/pages/login.html"
        self.assertTrue(handler._is_public_path())

        handler.path = "/.env"
        self.assertFalse(handler._is_public_path())

        handler.path = "/server.py"
        self.assertFalse(handler._is_public_path())

        handler.path = "/pages/%2e%2e/.env"
        self.assertFalse(handler._is_public_path())

    def test_air_quality_url_is_fixed_and_requests_all_cities(self):
        parsed = urlsplit(server.build_air_quality_url())
        query = parse_qs(parsed.query)

        self.assertEqual(parsed.scheme, "https")
        self.assertEqual(parsed.netloc, "air-quality-api.open-meteo.com")
        self.assertEqual(parsed.path, "/v1/air-quality")
        self.assertEqual(query["current"], ["us_aqi,pm2_5,pm10,nitrogen_dioxide"])
        self.assertEqual(query["hourly"], ["us_aqi"])
        self.assertEqual(query["past_hours"], ["12"])
        self.assertEqual(query["forecast_hours"], ["13"])
        self.assertEqual(query["domains"], ["cams_global"])
        self.assertEqual(query["timeformat"], ["unixtime"])
        self.assertEqual(query["timezone"], ["GMT"])
        self.assertEqual(len(query["latitude"][0].split(",")), len(server.AIR_QUALITY_CITIES))
        self.assertEqual(len(query["longitude"][0].split(",")), len(server.AIR_QUALITY_CITIES))

    def test_parse_air_quality_response_returns_ranked_top_five(self):
        fetched_at = datetime(2026, 12, 1, 0, 5, tzinfo=timezone.utc)
        recorded_at = int(datetime(2026, 12, 1, 0, 0, tzinfo=timezone.utc).timestamp())

        payload = server.parse_air_quality_response(
            air_quality_response(recorded_at), fetched_at=fetched_at
        )

        last_index = len(server.AIR_QUALITY_CITIES) - 1
        self.assertEqual(len(payload["items"]), 5)
        self.assertEqual(payload["items"][0]["id"], server.AIR_QUALITY_CITIES[-1]["id"])
        self.assertEqual(payload["items"][0]["sensor"], server.AIR_QUALITY_CITIES[-1]["name"])
        self.assertEqual(payload["items"][0]["location"], "Việt Nam")
        self.assertEqual([item["rank"] for item in payload["items"]], [1, 2, 3, 4, 5])
        self.assertEqual(
            [item["aqi"] for item in payload["items"]],
            sorted((item["aqi"] for item in payload["items"]), reverse=True),
        )
        self.assertEqual(payload["items"][0]["recordedAt"], "2026-12-01T00:00:00Z")
        self.assertEqual(payload["items"][0]["aqi"], 72 + last_index)
        self.assertEqual(payload["items"][0]["pm25"], 18.5 + last_index)
        self.assertEqual(payload["items"][0]["pm10"], 31.2 + last_index)
        self.assertEqual(payload["items"][0]["no2"], 14.8 + last_index)
        self.assertEqual(len(payload["items"][0]["hourly"]), 25)
        self.assertEqual(payload["items"][0]["hourly"][0]["recordedAt"], "2026-11-30T12:00:00Z")
        self.assertEqual(payload["items"][0]["hourly"][0]["period"], "past")
        self.assertEqual(payload["items"][0]["hourly"][12]["recordedAt"], "2026-12-01T00:00:00Z")
        self.assertEqual(payload["items"][0]["hourly"][12]["period"], "current")
        self.assertEqual(payload["items"][0]["hourly"][13]["period"], "forecast")
        self.assertEqual(payload["items"][0]["hourly"][-1]["recordedAt"], "2026-12-01T12:00:00Z")
        periods = [point["period"] for point in payload["items"][0]["hourly"]]
        self.assertEqual(periods.count("past"), 12)
        self.assertEqual(periods.count("current"), 1)
        self.assertEqual(periods.count("forecast"), 12)
        self.assertEqual(payload["meta"]["source"], "Open-Meteo")
        self.assertEqual(payload["meta"]["provider"], "CAMS Global")
        self.assertEqual(payload["meta"]["standard"], "US AQI")
        self.assertTrue(payload["meta"]["modelled"])
        self.assertFalse(payload["meta"]["isStale"])
        self.assertEqual(payload["meta"]["fetchedAt"], "2026-12-01T00:05:00Z")
        self.assertEqual(payload["meta"]["refreshAfterSeconds"], 900)
        self.assertEqual(payload["meta"]["scope"], server.AIR_QUALITY_SCOPE)
        self.assertEqual(payload["meta"]["coverageCount"], len(server.AIR_QUALITY_CITIES))
        self.assertEqual(payload["meta"]["validCityCount"], len(server.AIR_QUALITY_CITIES))
        self.assertEqual(payload["meta"]["displayCount"], 5)
        self.assertEqual(payload["meta"]["rankingMetric"], "US AQI")
        self.assertEqual(payload["meta"]["hourlyPastHours"], 12)
        self.assertEqual(payload["meta"]["hourlyFutureHours"], 12)
        self.assertEqual(payload["meta"]["hourlyPointCount"], 25)

    def test_parse_air_quality_response_preserves_hourly_gaps_and_skips_bad_timeline(self):
        fetched_at = datetime(2026, 12, 1, 0, 5, tzinfo=timezone.utc)
        recorded_at = int(datetime(2026, 12, 1, 0, 0, tzinfo=timezone.utc).timestamp())
        response = air_quality_response(recorded_at)
        response[-1]["hourly"]["us_aqi"][4] = None
        response[-2]["hourly"]["time"][7] += 60

        payload = server.parse_air_quality_response(response, fetched_at=fetched_at)

        self.assertEqual(payload["meta"]["validCityCount"], len(server.AIR_QUALITY_CITIES) - 1)
        self.assertEqual(payload["items"][0]["id"], server.AIR_QUALITY_CITIES[-1]["id"])
        self.assertIsNone(payload["items"][0]["hourly"][4]["aqi"])
        self.assertNotIn(
            server.AIR_QUALITY_CITIES[-2]["id"],
            [item["id"] for item in payload["items"]],
        )

    def test_parse_air_quality_response_skips_bad_city_and_rejects_insufficient_data(self):
        fetched_at = datetime(2026, 12, 1, 0, 5, tzinfo=timezone.utc)
        recorded_at = int(datetime(2026, 12, 1, 0, 0, tzinfo=timezone.utc).timestamp())
        invalid_number = air_quality_response(recorded_at)
        invalid_number[0]["current"]["pm2_5"] = float("nan")

        partial_payload = server.parse_air_quality_response(
            invalid_number, fetched_at=fetched_at
        )
        self.assertEqual(len(partial_payload["items"]), 5)
        self.assertEqual(
            partial_payload["meta"]["validCityCount"], len(server.AIR_QUALITY_CITIES) - 1
        )

        insufficient = air_quality_response(recorded_at)
        for index in range(server.AIR_QUALITY_TOP_LIMIT - 1, len(insufficient)):
            insufficient[index]["current"]["pm2_5"] = None
        with self.assertRaises(server.ApiError) as insufficient_context:
            server.parse_air_quality_response(insufficient, fetched_at=fetched_at)
        self.assertEqual(insufficient_context.exception.code, "air_quality_invalid_response")

        old_time = air_quality_response(recorded_at - server.AIR_QUALITY_MAX_AGE_SECONDS - 1)
        with self.assertRaises(server.ApiError) as time_context:
            server.parse_air_quality_response(old_time, fetched_at=fetched_at)
        self.assertEqual(time_context.exception.code, "air_quality_invalid_response")

    def test_air_quality_ranking_uses_city_name_as_tie_breaker(self):
        fetched_at = datetime(2026, 12, 1, 0, 5, tzinfo=timezone.utc)
        recorded_at = int(datetime(2026, 12, 1, 0, 0, tzinfo=timezone.utc).timestamp())
        tied = air_quality_response(recorded_at)
        for result in tied:
            result["current"]["us_aqi"] = 100

        payload = server.parse_air_quality_response(tied, fetched_at=fetched_at)
        expected = sorted(
            (city["name"] for city in server.AIR_QUALITY_CITIES),
            key=str.casefold,
        )[:5]

        self.assertEqual([item["sensor"] for item in payload["items"]], expected)
        self.assertEqual([item["rank"] for item in payload["items"]], [1, 2, 3, 4, 5])

    def test_air_quality_cache_is_fresh_then_falls_back_to_stale(self):
        fetched_at = datetime(2026, 12, 1, 0, 5, tzinfo=timezone.utc)
        recorded_at = int(datetime(2026, 12, 1, 0, 0, tzinfo=timezone.utc).timestamp())
        upstream_payload = air_quality_response(recorded_at)
        calls = []

        def fake_open(request, timeout):
            calls.append((request, timeout))
            if len(calls) == 1:
                return FakeResponse(upstream_payload)
            raise urllib.error.URLError("offline")

        clock_value = [100.0]
        first = server.get_air_quality_payload(
            opener=fake_open, clock=lambda: clock_value[0], fetched_at=fetched_at
        )
        clock_value[0] = 200.0
        cached = server.get_air_quality_payload(
            opener=fake_open, clock=lambda: clock_value[0], fetched_at=fetched_at
        )

        self.assertEqual(len(calls), 1)
        self.assertEqual(calls[0][1], server.AIR_QUALITY_TIMEOUT_SECONDS)
        self.assertEqual(first, cached)
        self.assertFalse(cached["meta"]["isStale"])

        expected_hourly_aqi = cached["items"][0]["hourly"][0]["aqi"]
        cached["items"][0]["hourly"][0]["aqi"] = -1
        isolated_cache_read = server.get_air_quality_payload(
            opener=fake_open, clock=lambda: clock_value[0], fetched_at=fetched_at
        )
        self.assertEqual(len(calls), 1)
        self.assertEqual(
            isolated_cache_read["items"][0]["hourly"][0]["aqi"], expected_hourly_aqi
        )

        clock_value[0] = 1_000.0
        stale = server.get_air_quality_payload(
            opener=fake_open, clock=lambda: clock_value[0], fetched_at=fetched_at
        )

        self.assertEqual(len(calls), 2)
        self.assertTrue(stale["meta"]["isStale"])
        self.assertEqual(stale["meta"]["fetchedAt"], first["meta"]["fetchedAt"])
        self.assertFalse(first["meta"]["isStale"])

        clock_value[0] = 1_010.0
        retry_cached = server.get_air_quality_payload(
            opener=fake_open, clock=lambda: clock_value[0], fetched_at=fetched_at
        )
        self.assertEqual(len(calls), 2)
        self.assertTrue(retry_cached["meta"]["isStale"])

        clock_value[0] = 100.0 + server.AIR_QUALITY_STALE_MAX_SECONDS + 1
        with self.assertRaises(server.ApiError):
            server.get_air_quality_payload(
                opener=fake_open, clock=lambda: clock_value[0], fetched_at=fetched_at
            )
        self.assertEqual(len(calls), 3)


if __name__ == "__main__":
    unittest.main()
