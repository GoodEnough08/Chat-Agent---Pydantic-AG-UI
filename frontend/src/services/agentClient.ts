import { HttpAgent } from "@ag-ui/client";
import { DEFAULT_CHAT_STATE } from "../types/chat";

const DEFAULT_AGENT_URL = import.meta.env.DEV
  ? "http://localhost:8000/agent"
  : "https://chatagent-backend-hnrs.onrender.com/agent";

const AGENT_URL =
  import.meta.env.VITE_AGENT_URL?.trim().replace(/\/$/, "") ||
  (import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL.trim().replace(/\/$/, "")}/agent`
    : DEFAULT_AGENT_URL);

export const AGENT_ID = "default";

/**
 * AG-UI HttpAgent connected directly to the FastAPI + Pydantic AI /agent endpoint.
 * CopilotKit manages its lifecycle, SSE streaming, and shared state sync.
 */
export const chatAgentClient = new HttpAgent({
  url: AGENT_URL,
  agentId: AGENT_ID,
  initialState: { ...DEFAULT_CHAT_STATE },
});
