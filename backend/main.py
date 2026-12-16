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

# Allow both the deployed Render Static Site and local Vite dev servers
default_origins = [
    "https://chatagent-frontend.onrender.com",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
extra_origins = [
    origin.strip().rstrip("/")
    for origin in (
        os.getenv("FRONTEND_ORIGINS") or os.getenv("FRONTEND_ORIGIN") or ""
    ).split(",")
    if origin.strip()
]
allowed_origins = list(dict.fromkeys([*default_origins, *extra_origins]))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
