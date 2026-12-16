# AI-Powered Chat Interface

A modern, full-stack AI chatbot application built with **React, TypeScript, Vite, Tailwind CSS, CopilotKit** on the frontend and **Python, FastAPI, Pydantic AI, and the AG-UI protocol** on the backend.

---

## 1. Project Overview

This project demonstrates how to connect a responsive, ChatGPT-inspired React interface to a type-safe Python AI agent powered by **Google Gemini** over the open **AG-UI (Agent–User Interaction)** protocol.

Key capabilities:
- Real-time token streaming via Server-Sent Events (SSE)
- Bi-directional **shared state** (`topic`, `assistant_mode`, `notes`, `message_count`) synchronized between the React UI and the Pydantic AI agent
- Multi-conversation history persisted in `localStorage` (create, switch, delete, and clear conversations)
- Responsive desktop/mobile layout with dark and light mode
- Error handling with one-click retry and stream cancellation

---

## 2. Technologies Used

### Frontend
- **React 19 + TypeScript** — component-based UI with strict static typing
- **Vite** — fast dev server and bundler
- **Tailwind CSS v4** — utility-first styling with class-based dark mode
- **CopilotKit (`@copilotkit/react-core/v2`)** — agent lifecycle management (`CopilotKitProvider`, `useAgent`, `useCopilotKit`)
- **AG-UI Client (`@ag-ui/client`)** — `HttpAgent` for direct SSE communication with the Python backend
- **Lucide React** — lightweight icons

### Backend
- **Python 3.12**
- **FastAPI + Uvicorn** — async ASGI web server required by Pydantic AI's streaming AG-UI adapter
- **Pydantic AI (`pydantic-ai-slim[ag-ui,google]`)** — type-safe AI agent framework with native AG-UI support and Google Gemini integration
- **python-dotenv** — loads API keys and configuration from `backend/.env`

---

## 3. Application Architecture

```text
┌──────────────────────────────────────────────────────────┐
│  Frontend (React + TypeScript + Vite)                    │
│  - Sidebar (conversation history, theme toggle)          │
│  - ChatWindow & MessageBubble (streaming, auto-scroll)   │
│  - SharedStatePanel (topic, mode, pinned notes)          │
│  - CopilotKitProvider + useAgent + @ag-ui/client         │
└───────────────────────────┬──────────────────────────────┘
                            │  HTTP POST + SSE (AG-UI)
                            ▼
┌──────────────────────────────────────────────────────────┐
│  Backend (FastAPI + Pydantic AI)                         │
│  - CORSMiddleware (allows http://localhost:5173)         │
│  - GET /health                                           │
│  - POST /agent -> AGUIAdapter.dispatch_request(...)      │
│  - chat_agent (StateDeps[ChatState], dynamic prompts,    │
│    shared-state tools)                                   │
└───────────────────────────┬──────────────────────────────┘
                            │  HTTPS (GEMINI_API_KEY)
                            ▼
┌──────────────────────────────────────────────────────────┐
│  Google Gemini API (google:gemini-3.5-flash-lite)             │
└──────────────────────────────────────────────────────────┘
```

### Directory Structure
```text
ChatAgent/
├── backend/
│   ├── agent/
│   │   ├── __init__.py
│   │   ├── chat_agent.py   # Pydantic AI agent, dynamic instructions, shared-state tools
│   │   └── state.py        # ChatState Pydantic model
│   ├── api/
│   │   ├── __init__.py
│   │   └── routes.py       # /health and /agent (AGUIAdapter) endpoints
│   ├── main.py             # FastAPI app, dotenv loading, CORS middleware
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChatInput.tsx
│   │   │   ├── ChatWindow.tsx
│   │   │   ├── MessageBubble.tsx
│   │   │   ├── SharedStatePanel.tsx
│   │   │   └── Sidebar.tsx
│   │   ├── hooks/
│   │   │   ├── useConversations.ts
│   │   │   └── useTheme.ts
│   │   ├── services/
│   │   │   └── agentClient.ts  # HttpAgent pointing to FastAPI /agent
│   │   ├── types/
│   │   │   └── chat.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
├── .gitignore
└── README.md
```

### Key Engineering Decisions
- **FastAPI instead of Flask:** Pydantic AI's official `AGUIAdapter` is built on Starlette/FastAPI (ASGI) to stream async Server-Sent Events natively.
- **Direct Vite + FastAPI connection:** Instead of adding a Next.js server just to proxy CopilotKit requests, `@ag-ui/client`'s `HttpAgent` connects the Vite SPA directly to FastAPI using `selfManagedAgents` in `CopilotKitProvider`.
- **Custom UI + CopilotKit hooks:** Building custom React components (`Sidebar`, `ChatWindow`, `SharedStatePanel`) wired to `useAgent` and `useCopilotKit` gives full control over multi-conversation history, retry UX, and responsive layout while still using the official CopilotKit + AG-UI stack.

---

## 4. How Frontend and Backend Communicate

1. When the user sends a message in `ChatInput`, `App.tsx` appends the user message to `agent` via `agent.addMessage(...)` and calls `copilotkit.runAgent({ agent })`.
2. `@ag-ui/client`'s `HttpAgent` sends a `POST http://localhost:8000/agent` request containing the AG-UI `RunAgentInput` payload (`threadId`, `runId`, `messages`, and current `state`).
3. FastAPI's `CORSMiddleware` allows cross-origin requests from `http://localhost:5173`.
4. `AGUIAdapter.dispatch_request` streams back **Server-Sent Events (SSE)** (`RUN_STARTED`, `TEXT_MESSAGE_START`, `TEXT_MESSAGE_CONTENT`, `TOOL_CALL_*`, `STATE_SNAPSHOT`, `TEXT_MESSAGE_END`, `RUN_FINISHED`).
5. CopilotKit updates `agent.messages` and `agent.state` incrementally, causing React to render tokens and state changes live.

---

## 5. How Pydantic AI Works in This Project

- **Agent Definition (`backend/agent/chat_agent.py`):** `chat_agent` is initialized with `MODEL_NAME` (`google:gemini-3.5-flash-lite`), `deps_type=StateDeps[ChatState]`, and `defer_model_check=True` (so the FastAPI server can boot and serve `/health` even before an API key is configured).
- **Dynamic Instructions (`@chat_agent.instructions`):** Before each model call, `dynamic_state_instructions` reads `ctx.deps.state` (`topic`, `assistant_mode`, `notes`) and injects them into the system prompt so the model's tone and focus adapt immediately to UI changes.
- **Tools (`@chat_agent.tool`):** Tools (`set_topic`, `set_assistant_mode`, `add_session_note`, `clear_session_notes`) allow the AI agent to update shared state when requested in natural language.

---

## 6. How AG-UI Is Integrated

- **Backend:** `backend/api/routes.py` delegates `POST /agent` directly to `AGUIAdapter.dispatch_request(request, agent=chat_agent, deps=StateDeps(ChatState()))`. No custom SSE serialization is needed.
- **Frontend:** `frontend/src/services/agentClient.ts` instantiates `new HttpAgent({ url: "http://localhost:8000/agent", ... })` and registers it with `<CopilotKitProvider selfManagedAgents={{ default: chatAgentClient }}>`.

---

## 7. How Shared State Works

Shared state is modeled identically on both sides:
- **Backend:** `ChatState` in `backend/agent/state.py` (`topic`, `assistant_mode`, `notes`, `message_count`).
- **Frontend:** `ChatState` in `frontend/src/types/chat.ts`.

**Two-way synchronization:**
1. **Frontend → Backend:** Editing the topic, mode, or notes in `SharedStatePanel` calls `agent.setState(...)`. On the next message, AG-UI sends that updated `state` to FastAPI, where `StateDeps` hydrates `ctx.deps.state`.
2. **Backend → Frontend:** When the agent invokes a tool (e.g., *"Switch to tutor mode and add a note about SSE"*), the tool mutates `ctx.deps.state` and returns `ToolReturn(return_value=..., metadata=[StateSnapshotEvent(...)])`. `AGUIAdapter` emits the `STATE_SNAPSHOT` SSE event, and `SharedStatePanel` updates automatically.

---

## 8. Installation Instructions

### Prerequisites
- Python 3.10+ (tested on 3.12.3)
- Node.js 18+ and npm (tested on Node 20.20.2)
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### Backend Setup
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### Frontend Setup
```bash
cd frontend
npm install
```

---

## 9. Environment Variable Configuration

Create `backend/.env` from the example template:
```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:
```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
MODEL_NAME=google:gemini-3.5-flash-lite
FRONTEND_ORIGIN=http://localhost:5173
```

> **Security note:** `GEMINI_API_KEY` is only read on the Python backend and is never exposed to the React frontend. `backend/.env` is excluded in `.gitignore`.

Optional frontend environment variable (`frontend/.env`):
```env
VITE_API_URL=http://localhost:8000
```

---

## 10. How to Run the Application

Open two terminals:

**Terminal 1 — Start the FastAPI backend:**
```bash
cd backend
source .venv/bin/activate
uvicorn main:app --reload --port 8000
```
Verify it is running at `http://localhost:8000/health`.

**Terminal 2 — Start the Vite React frontend:**
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 11. Testing

Run the backend integration tests (uses Pydantic AI's `TestModel`, no live API key required):
```bash
backend/.venv/bin/python -m unittest discover -s backend/tests -v
```

Run the frontend typecheck, production build, and linter:
```bash
cd frontend && npm run build && npm run lint
```

---

## 12. Challenges Faced and Solutions

1. **Connecting Vite (non-Next.js) to CopilotKit:**
   - *Challenge:* Many CopilotKit examples assume a Next.js API route (`/api/copilotkit`).
   - *Solution:* Used `@copilotkit/react-core/v2`'s `CopilotKitProvider` with `selfManagedAgents` and `@ag-ui/client`'s `HttpAgent` to connect directly to FastAPI over CORS.
2. **Eager API key validation at import time:**
   - *Challenge:* `Agent('google:gemini-3.5-flash-lite')` raises `UserError` at import time if `GEMINI_API_KEY`/`GOOGLE_API_KEY` is not yet set, preventing the server from starting.
   - *Solution:* Passed `defer_model_check=True` to `Agent(...)` and added an explicit key check in `POST /agent` so `/health` always works and missing-key errors return a clear HTTP 500 JSON response.
3. **Syncing backend tool state mutations back to React:**
   - *Challenge:* Mutating `ctx.deps.state` inside a Pydantic AI tool alone does not automatically push a snapshot unless an AG-UI state event is emitted.
   - *Solution:* Returned `ToolReturn(return_value=..., metadata=[StateSnapshotEvent(type=EventType.STATE_SNAPSHOT, snapshot=ctx.deps.state.model_dump())])` from each shared-state tool.

---

## 12. Future Improvements

- Persist conversation history in a SQLite/PostgreSQL database instead of `localStorage`
- Render Markdown and syntax-highlighted code blocks in AI message bubbles
- Add unit tests (pytest) and end-to-end browser tests (Playwright)
- Support file/image attachments and multi-model switching from the UI

