import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from pydantic_ai.models.test import TestModel

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from agent import chat_agent  # noqa: E402
from main import app  # noqa: E402


class TestChatAgentAPI(unittest.TestCase):
    """Integration tests for FastAPI health, key guards, and AG-UI SSE streaming."""

    def setUp(self) -> None:
        self.client = TestClient(app)

    def test_health_without_api_key(self) -> None:
        with patch.dict(os.environ, {"GEMINI_API_KEY": "", "GOOGLE_API_KEY": ""}):
            resp = self.client.get("/health")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["status"], "ok")
        self.assertFalse(data["api_key_configured"])

    def test_agent_rejects_placeholder_key(self) -> None:
        with patch.dict(
            os.environ,
            {"GEMINI_API_KEY": "your_gemini_api_key_here", "GOOGLE_API_KEY": ""},
        ):
            resp = self.client.post("/agent", json={})
        self.assertEqual(resp.status_code, 500)
        self.assertIn("GEMINI_API_KEY", resp.json()["error"])

    def test_agent_streams_ag_ui_and_state_snapshot(self) -> None:
        payload = {
            "threadId": "test-thread",
            "runId": "test-run",
            "state": {
                "topic": "General",
                "assistant_mode": "helpful",
                "notes": [],
                "message_count": 0,
            },
            "messages": [{"id": "m1", "role": "user", "content": "Hello"}],
            "tools": [],
            "context": [],
            "forwardedProps": {},
        }
        events: list[str] = []
        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-key-for-mock"}):
            with chat_agent.override(model=TestModel()):
                with self.client.stream(
                    "POST",
                    "/agent",
                    json=payload,
                    headers={"Accept": "text/event-stream"},
                ) as resp:
                    self.assertEqual(resp.status_code, 200)
                    for line in resp.iter_lines():
                        if line.startswith("data: "):
                            events.append(line)

        joined = "\n".join(events)
        self.assertIn('"type":"RUN_STARTED"', joined)
        self.assertIn('"type":"STATE_SNAPSHOT"', joined)
        self.assertIn('"type":"TEXT_MESSAGE_CONTENT"', joined)
        self.assertIn('"type":"RUN_FINISHED"', joined)


if __name__ == "__main__":
    unittest.main()
