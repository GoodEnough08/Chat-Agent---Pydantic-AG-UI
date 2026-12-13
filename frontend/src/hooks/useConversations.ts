import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_CHAT_STATE,
  type ChatMessage,
  type ChatState,
  type Conversation,
} from "../types/chat";

const STORAGE_KEY = "chatagent.conversations";

function createEmptyConversation(): Conversation {
  return {
    id: crypto.randomUUID(),
    title: "New conversation",
    messages: [],
    state: { ...DEFAULT_CHAT_STATE },
    updatedAt: Date.now(),
  };
}

function loadInitialConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Conversation[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall back to a fresh conversation if localStorage is corrupted
  }
  return [createEmptyConversation()];
}

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>(
    loadInitialConversations,
  );
  const [activeId, setActiveId] = useState<string>(
    () => loadInitialConversations()[0].id,
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
  }, [conversations]);

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? conversations[0];

  const createConversation = useCallback(() => {
    const next = createEmptyConversation();
    setConversations((prev) => [next, ...prev]);
    setActiveId(next.id);
    return next;
  }, []);

  const selectConversation = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  const updateConversation = useCallback(
    (id: string, messages: ChatMessage[], state: ChatState) => {
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== id) return conv;
          const firstUserMsg = messages.find((m) => m.role === "user");
          const derivedTitle = firstUserMsg
            ? firstUserMsg.content.slice(0, 36) +
              (firstUserMsg.content.length > 36 ? "..." : "")
            : "New conversation";
          return {
            ...conv,
            title: derivedTitle,
            messages,
            state,
            updatedAt: Date.now(),
          };
        }),
      );
    },
    [],
  );

  const deleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => {
        const remaining = prev.filter((c) => c.id !== id);
        if (remaining.length === 0) {
          const fresh = createEmptyConversation();
          setActiveId(fresh.id);
          return [fresh];
        }
        if (id === activeId) {
          setActiveId(remaining[0].id);
        }
        return remaining;
      });
    },
    [activeId],
  );

  return {
    conversations,
    activeConversation,
    createConversation,
    selectConversation,
    updateConversation,
    deleteConversation,
  };
}

