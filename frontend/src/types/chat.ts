export type AssistantMode = "helpful" | "concise" | "tutor";

export interface ChatState {
  topic: string;
  assistant_mode: AssistantMode;
  notes: string[];
  message_count: number;
}

export const DEFAULT_CHAT_STATE: ChatState = {
  topic: "General",
  assistant_mode: "helpful",
  notes: [],
  message_count: 0,
};

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt?: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  state: ChatState;
  updatedAt: number;
}

