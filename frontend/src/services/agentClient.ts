import { HttpAgent } from "@ag-ui/client";
import { DEFAULT_CHAT_STATE } from "../types/chat";

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

export const AGENT_ID = "default";

/**
 * AG-UI HttpAgent connected directly to the FastAPI + Pydantic AI /agent endpoint.
 * CopilotKit manages its lifecycle, SSE streaming, and shared state sync.
 */
export const chatAgentClient = new HttpAgent({
  url: `${API_BASE_URL}/agent`,
  agentId: AGENT_ID,
  initialState: { ...DEFAULT_CHAT_STATE },
});

