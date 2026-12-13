import os
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Load environment variables before importing the agent so MODEL_NAME and API keys are set
load_dotenv()

from api import router  # noqa: E402

app = FastAPI(
    title="AI Chat Agent API",
    description="FastAPI + Pydantic AI + AG-UI backend for the AI-Powered Chat Interface.",
    version="0.1.0",
)

# Allow the Vite dev server to call our FastAPI backend from the browser
frontend_origin = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
