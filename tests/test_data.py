import json
import unittest
from datetime import datetime
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DB_PATH = ROOT / "assets" / "data" / "db.json"

COLLECTIONS = {
    "users",
    "lessons",
    "sensors",
    "readings",
    "recycleTips",
    "exercises",
    "submissions",
}

REQUIRED_FIELDS = {
    "users": {"id", "name", "email", "role", "status"},
    "lessons": {
        "id",
        "title",
        "topic",
        "summary",
        "content",
        "status",
        "authorId",
        "updatedAt",
    },
    "sensors": {"id", "name", "location", "params", "status", "updatedAt"},
    "readings": {"id", "sensorId", "aqi", "pm25", "cod", "recordedAt"},
    "recycleTips": {
        "id",
        "wasteType",
        "process",
        "feasibility",
        "summary",
        "status",
    },
    "exercises": {
        "id",
        "title",
        "summary",
        "scenario",
        "steps",
        "rubric",
        "solutionSteps",
        "dueAt",
        "status",
        "authorId",
        "updatedAt",
    },
    "submissions": {
        "id",
        "exerciseId",
        "userId",
        "answers",
        "submittedAt",
        "status",
        "score",
        "feedback",
        "graderId",
        "gradedAt",
    },
}

STATUS_ENUMS = {
    "users": {"Hoạt động", "Vô hiệu hóa"},
    "lessons": {"Nháp", "Đã xuất bản", "Lưu trữ"},
    "sensors": {"Hoạt động", "Lưu trữ"},
    "recycleTips": {"Đang chờ", "Đã duyệt", "Bị từ chối", "Lưu trữ"},
    "exercises": {"Nháp", "Đã xuất bản"},
    "submissions": {"Đang chờ", "Đã chấm", "Bị trả lại"},
}

TIMESTAMP_FIELDS = {
    "lessons": ("updatedAt",),
    "sensors": ("updatedAt",),
    "readings": ("recordedAt",),
    "exercises": ("dueAt", "updatedAt"),
    "submissions": ("submittedAt", "gradedAt"),
}


def parse_iso_timestamp(value):
    if not isinstance(value, str) or not value.strip():
        raise ValueError("timestamp must be a non-empty string")
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.utcoffset() is None:
        raise ValueError("timestamp must include a UTC offset")
    return parsed


class DataFixtureTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(DB_PATH.read_text(encoding="utf-8"))

    def test_has_seven_collections_with_at_least_six_records_each(self):
        self.assertEqual(set(self.data), COLLECTIONS)
        for name in COLLECTIONS:
            with self.subTest(collection=name):
                self.assertIsInstance(self.data[name], list)
                self.assertGreaterEqual(len(self.data[name]), 6)

    def test_fixtures_cover_empty_and_archived_states(self):
        self.assertTrue(any(lesson["summary"] == "" for lesson in self.data["lessons"]))
        self.assertTrue(any(lesson["status"] == "Lưu trữ" for lesson in self.data["lessons"]))
        sensors_with_readings = {row["sensorId"] for row in self.data["readings"]}
        self.assertTrue(any(
            sensor["status"] == "Hoạt động" and sensor["id"] not in sensors_with_readings
            for sensor in self.data["sensors"]
        ))

    def test_ids_are_non_empty_and_unique_within_each_collection(self):
        for name in COLLECTIONS:
            ids = [row.get("id") for row in self.data[name]]
            with self.subTest(collection=name):
                self.assertTrue(all(isinstance(item_id, str) and item_id for item_id in ids))
                self.assertEqual(len(ids), len(set(ids)), f"duplicate id in {name}")

    def test_required_enriched_teacher_fields_are_present(self):
        for name, required in REQUIRED_FIELDS.items():
            for row in self.data[name]:
                with self.subTest(collection=name, item=row.get("id")):
                    self.assertFalse(required - row.keys(), f"missing fields: {required - row.keys()}")

        teachers = [user for user in self.data["users"] if user["role"] == "teacher"]
        self.assertTrue(teachers, "at least one teacher fixture is required")
        for teacher in teachers:
            self.assertIsInstance(teacher.get("className"), str)
            self.assertTrue(teacher["className"].strip())

        for lesson in self.data["lessons"]:
            self.assertTrue(lesson["content"].strip())
        for sensor in self.data["sensors"]:
            self.assertIsInstance(sensor["params"], list)
            self.assertTrue(sensor["params"])
        for exercise in self.data["exercises"]:
            self.assertTrue(exercise["scenario"].strip())
            self.assertTrue(exercise["steps"])
            self.assertEqual(len(exercise["steps"]), len(exercise["solutionSteps"]))
        for submission in self.data["submissions"]:
            self.assertIsInstance(submission["answers"], list)
            self.assertTrue(submission["answers"])

    def test_status_values_and_roles_use_supported_enums(self):
        for name, allowed in STATUS_ENUMS.items():
            for row in self.data[name]:
                with self.subTest(collection=name, item=row["id"]):
                    self.assertIn(row["status"], allowed)

        for user in self.data["users"]:
            self.assertIn(user["role"], {"admin", "teacher", "student"})
        for tip in self.data["recycleTips"]:
            self.assertIn(tip["feasibility"], {"Thấp", "Trung bình", "Cao"})

    def test_each_exercise_rubric_totals_ten_points(self):
        for exercise in self.data["exercises"]:
            rubric = exercise["rubric"]
            with self.subTest(exercise=exercise["id"]):
                self.assertIsInstance(rubric, list)
                self.assertTrue(rubric)
                self.assertTrue(
                    all(
                        isinstance(item, dict)
                        and isinstance(item.get("criterion"), str)
                        and item["criterion"].strip()
                        and isinstance(item.get("points"), (int, float))
                        and not isinstance(item["points"], bool)
                        and item["points"] > 0
                        for item in rubric
                    )
                )
                self.assertEqual(sum(item["points"] for item in rubric), 10)

    def test_timestamps_are_timezone_aware_iso_8601(self):
        for name, fields in TIMESTAMP_FIELDS.items():
            for row in self.data[name]:
                for field in fields:
                    value = row[field]
                    if value is None and name == "submissions" and field == "gradedAt":
                        continue
                    with self.subTest(collection=name, item=row["id"], field=field):
                        parse_iso_timestamp(value)

    def test_foreign_keys_reference_the_expected_entity_roles(self):
        users = {row["id"]: row for row in self.data["users"]}
        sensors = {row["id"] for row in self.data["sensors"]}
        exercises = {row["id"] for row in self.data["exercises"]}

        for lesson in self.data["lessons"]:
            self.assertIn(lesson["authorId"], users)
            self.assertEqual(users[lesson["authorId"]]["role"], "teacher")
        for exercise in self.data["exercises"]:
            self.assertIn(exercise["authorId"], users)
            self.assertEqual(users[exercise["authorId"]]["role"], "teacher")
        for reading in self.data["readings"]:
            self.assertIn(reading["sensorId"], sensors)
        for submission in self.data["submissions"]:
            with self.subTest(submission=submission["id"]):
                self.assertIn(submission["exerciseId"], exercises)
                self.assertIn(submission["userId"], users)
                self.assertEqual(users[submission["userId"]]["role"], "student")
                if submission["graderId"] is not None:
                    self.assertIn(submission["graderId"], users)
                    self.assertEqual(users[submission["graderId"]]["role"], "teacher")

    def test_submission_grading_fields_match_status(self):
        for submission in self.data["submissions"]:
            with self.subTest(submission=submission["id"]):
                if submission["status"] == "Đã chấm":
                    self.assertIsInstance(submission["score"], (int, float))
                    self.assertNotIsInstance(submission["score"], bool)
                    self.assertGreaterEqual(submission["score"], 0)
                    self.assertLessEqual(submission["score"], 10)
                    self.assertTrue(submission["feedback"].strip())
                    self.assertIsNotNone(submission["graderId"])
                    self.assertIsNotNone(submission["gradedAt"])
                elif submission["status"] == "Đang chờ":
                    self.assertIsNone(submission["score"])
                    self.assertEqual(submission["feedback"], "")
                    self.assertIsNone(submission["graderId"])
                    self.assertIsNone(submission["gradedAt"])
                else:  # Bị trả lại
                    self.assertIsNone(submission["score"])
                    self.assertTrue(submission["feedback"].strip())
                    self.assertIsNotNone(submission["graderId"])
                    self.assertIsNotNone(submission["gradedAt"])


if __name__ == "__main__":
    unittest.main()
