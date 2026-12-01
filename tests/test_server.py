import json
import os
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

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


class ServerTests(unittest.TestCase):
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


if __name__ == "__main__":
    unittest.main()
