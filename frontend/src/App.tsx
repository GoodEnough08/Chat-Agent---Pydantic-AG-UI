import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CopilotKitProvider,
  useAgent,
  useCopilotKit,
} from "@copilotkit/react-core/v2";
import { Menu, RotateCcw, SlidersHorizontal, Trash2 } from "lucide-react";
import { ChatInput } from "./components/ChatInput";
import { ChatWindow } from "./components/ChatWindow";
import { SharedStatePanel } from "./components/SharedStatePanel";
import { Sidebar } from "./components/Sidebar";
import { useConversations } from "./hooks/useConversations";
import { useTheme } from "./hooks/useTheme";
import { AGENT_ID, chatAgentClient } from "./services/agentClient";
import {
  DEFAULT_CHAT_STATE,
  type ChatMessage,
  type ChatState,
} from "./types/chat";

function extractTextContent(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .filter(
        (part): part is { type: string; text?: string } =>
          typeof part === "object" && part !== null && part.type === "text",
      )
      .map((part) => part.text ?? "")
      .join("");
  }
  return "";
}

function normalizeState(raw: unknown): ChatState {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_CHAT_STATE };
  const s = raw as Partial<ChatState>;
  return {
    topic: typeof s.topic === "string" ? s.topic : DEFAULT_CHAT_STATE.topic,
    assistant_mode:
      s.assistant_mode === "helpful" ||
      s.assistant_mode === "concise" ||
      s.assistant_mode === "tutor"
        ? s.assistant_mode
        : DEFAULT_CHAT_STATE.assistant_mode,
    notes: Array.isArray(s.notes) ? s.notes : [],
    message_count: typeof s.message_count === "number" ? s.message_count : 0,
  };
}

function ChatInterface() {
  const { copilotkit } = useCopilotKit();
  const { agent } = useAgent({ agentId: AGENT_ID });
  const { theme, toggleTheme } = useTheme();
  const {
    conversations,
    activeConversation,
    createConversation,
    selectConversation,
    updateConversation,
    deleteConversation,
  } = useConversations();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [statePanelOpen, setStatePanelOpen] = useState(
    () => window.innerWidth >= 1024,
  );
  const [error, setError] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);

  // Track which conversation is currently loaded into the AG-UI agent instance
  const loadedConvIdRef = useRef<string | null>(null);

  // Load saved messages & shared state into the agent when switching conversations
  useEffect(() => {
    if (loadedConvIdRef.current === activeConversation.id) return;
    loadedConvIdRef.current = activeConversation.id;

    if (agent.isRunning) {
      agent.abortRun();
    }
    agent.setMessages(
      activeConversation.messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
      })),
    );
    agent.setState({ ...activeConversation.state });
    setError(null);
    setLastPrompt(null);
  }, [activeConversation, agent]);

  const messages: ChatMessage[] = useMemo(() => {
    const filtered = agent.messages.filter(
      (m) => m.role === "user" || m.role === "assistant",
    );
    return filtered
      .map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: extractTextContent(m.content),
      }))
      .filter(
        (m, idx) =>
          m.role === "user" ||
          m.content.trim().length > 0 ||
          (agent.isRunning && idx === filtered.length - 1),
      );
  }, [agent.isRunning, agent.messages]);

  useEffect(() => {
    const subscription = agent.subscribe({
      onRunErrorEvent: ({ event }) => {
        setError(event.message || "Agent run failed. Please try again.");
      },
    });
    return () => subscription.unsubscribe();
  }, [agent]);

  const sharedState = useMemo(
    () => normalizeState(agent.state),
    [agent.state],
  );

  // Persist live messages & shared state back to localStorage for the active conversation
  useEffect(() => {
    if (loadedConvIdRef.current !== activeConversation.id) return;
    updateConversation(activeConversation.id, messages, sharedState);
  }, [activeConversation.id, messages, sharedState, updateConversation]);

  const handleStateChange = useCallback(
    (nextState: ChatState) => {
      agent.setState(nextState);
    },
    [agent],
  );

  const sendMessage = useCallback(
    async (text: string) => {
      setError(null);
      setLastPrompt(text);

      agent.setState({
        ...sharedState,
        message_count: sharedState.message_count + 1,
      });

      agent.addMessage({
        id: crypto.randomUUID(),
        role: "user",
        content: text,
      });

      try {
        await copilotkit.runAgent({ agent });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to reach the AI agent. Please check that the backend is running.";
        setError(message);
      }
    },
    [agent, copilotkit, sharedState],
  );

  const handleRetry = useCallback(async () => {
    if (!lastPrompt || agent.isRunning) return;
    setError(null);

    // Ensure message history ends with the user prompt (ModelRequest)
    // in case the previous run failed mid-stream after adding a partial assistant message.
    const trimmed = [...agent.messages];
    while (trimmed.length > 0 && trimmed[trimmed.length - 1].role !== "user") {
      trimmed.pop();
    }
    agent.setMessages(trimmed);

    try {
      await copilotkit.runAgent({ agent });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Retry failed. Please try again.";
      setError(message);
    }
  }, [agent, copilotkit, lastPrompt]);

  const handleClear = useCallback(() => {
    if (agent.isRunning) {
      agent.abortRun();
    }
    agent.setMessages([]);
    agent.setState({ ...DEFAULT_CHAT_STATE });
    setError(null);
    setLastPrompt(null);
  }, [agent]);

  return (
    <div className="flex h-dvh overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        conversations={conversations}
        activeId={activeConversation.id}
        isOpen={sidebarOpen}
        theme={theme}
        onClose={() => setSidebarOpen(false)}
        onNewChat={createConversation}
        onSelectChat={selectConversation}
        onDeleteChat={deleteConversation}
        onToggleTheme={toggleTheme}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open conversation history"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-slate-900"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold tracking-tight sm:text-base">
                {activeConversation.title}
              </h1>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                Topic: <span className="font-medium">{sharedState.topic}</span>{" "}
                · Mode:{" "}
                <span className="font-medium capitalize">
                  {sharedState.assistant_mode}
                </span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleClear}
              disabled={messages.length === 0 && !agent.isRunning}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>

            <button
              type="button"
              onClick={() => setStatePanelOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                statePanelOpen
                  ? "border-slate-900 bg-slate-900 text-white dark:border-indigo-500 dark:bg-indigo-600"
                  : "border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">State</span>
            </button>
          </div>
        </header>

        <ChatWindow
          messages={messages}
          isRunning={agent.isRunning}
          onSend={sendMessage}
          onStop={() => agent.abortRun()}
        />

        {error && (
          <div className="mx-3 mb-2 flex w-auto max-w-3xl items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 sm:mx-auto sm:w-full dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            <span className="truncate">{error}</span>
            {lastPrompt && (
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 font-medium text-white transition hover:bg-red-500"
              >
                <RotateCcw className="h-3 w-3" />
                Retry
              </button>
            )}
          </div>
        )}

        {messages.length > 0 && (
          <ChatInput
            onSend={sendMessage}
            onStop={() => agent.abortRun()}
            isRunning={agent.isRunning}
          />
        )}
      </div>

      <SharedStatePanel
        state={sharedState}
        onChangeState={handleStateChange}
        isOpen={statePanelOpen}
        onClose={() => setStatePanelOpen(false)}
      />
    </div>
  );
}

export function App() {
  return (
    <CopilotKitProvider
      selfManagedAgents={{ [AGENT_ID]: chatAgentClient }}
    >
      <ChatInterface />
    </CopilotKitProvider>
  );
}

export default App;
