import os
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse, Response
from pydantic_ai.ui import StateDeps
from pydantic_ai.ui.ag_ui import AGUIAdapter

from agent import ChatState, chat_agent

router = APIRouter()


def _has_valid_api_key() -> bool:
    key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or ""
    return bool(key.strip()) and key.strip() != "your_gemini_api_key_here"


@router.get("/health")
async def health_check() -> dict[str, str | bool]:
    """Verify the backend is running and whether a Gemini API key is configured."""
    return {
        "status": "ok",
        "api_key_configured": _has_valid_api_key(),
        "model": os.getenv("MODEL_NAME", "google:gemini-3.5-flash-lite"),
    }


@router.post("/agent")
async def run_agent(request: Request) -> Response:
    """AG-UI protocol endpoint that streams Pydantic AI responses over SSE."""
    if not _has_valid_api_key():
        return JSONResponse(
            status_code=500,
            content={
                "error": "Missing or placeholder GEMINI_API_KEY (or GOOGLE_API_KEY) in backend/.env."
            },
        )

    return await AGUIAdapter.dispatch_request(
        request,
        agent=chat_agent,
        deps=StateDeps(ChatState()),
    )

