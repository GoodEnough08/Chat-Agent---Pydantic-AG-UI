import { useEffect, useRef } from "react";
import { Sparkles } from "lucide-react";
import type { ChatMessage } from "../types/chat";
import { ChatInput } from "./ChatInput";
import { MessageBubble } from "./MessageBubble";

interface ChatWindowProps {
  messages: ChatMessage[];
  isRunning: boolean;
  onSend: (text: string) => void;
  onStop?: () => void;
}

const STARTER_PROMPTS = [
  "Explain how the AG-UI protocol works in simple terms.",
  "Help me set the topic to React Hooks and switch to tutor mode.",
  "Give me 3 Python FastAPI best practices for an internship project.",
];

export function ChatWindow({
  messages,
  isRunning,
  onSend,
  onStop,
}: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the latest message or streaming token
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isRunning]);

  const lastMessage = messages[messages.length - 1];
  const isWaitingForFirstToken =
    isRunning && (!lastMessage || lastMessage.role === "user");

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8 text-center">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
          <Sparkles className="h-5 w-5" />
        </div>
        <h2 className="text-lg font-semibold text-slate-900 sm:text-xl dark:text-slate-100">
          How can I help you today?
        </h2>
        <p className="mt-1 mb-5 max-w-md text-xs text-slate-500 sm:text-sm dark:text-slate-400">
          Powered by Pydantic AI, FastAPI, and CopilotKit over the AG-UI protocol.
        </p>

        <ChatInput
          onSend={onSend}
          onStop={onStop}
          isRunning={isRunning}
          centered
        />

        <div className="mt-4 grid w-full max-w-2xl gap-2 sm:grid-cols-3">
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onSend(prompt)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-xs leading-relaxed text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800/70"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto py-4">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-1">
        {messages.map((msg, idx) => {
          const isLastAssistant =
            isRunning &&
            idx === messages.length - 1 &&
            msg.role === "assistant";
          return (
            <MessageBubble
              key={msg.id}
              message={msg}
              isStreaming={isLastAssistant}
            />
          );
        })}

        {isWaitingForFirstToken && (
          <div className="flex items-center gap-2 px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
            <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.3s]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.15s]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
            <span className="ml-1">Thinking...</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}

