import { useState } from "react";
import { Plus, SlidersHorizontal, Trash2, X } from "lucide-react";
import type { AssistantMode, ChatState } from "../types/chat";

interface SharedStatePanelProps {
  state: ChatState;
  onChangeState: (next: ChatState) => void;
  isOpen: boolean;
  onClose: () => void;
}

const MODES: { value: AssistantMode; label: string; hint: string }[] = [
  { value: "helpful", label: "Helpful", hint: "Balanced & thorough" },
  { value: "concise", label: "Concise", hint: "Short & direct" },
  { value: "tutor", label: "Tutor", hint: "Step-by-step mentor" },
];

export function SharedStatePanel({
  state,
  onChangeState,
  isOpen,
  onClose,
}: SharedStatePanelProps) {
  const [newNote, setNewNote] = useState("");

  if (!isOpen) return null;

  const handleAddNote = () => {
    const trimmed = newNote.trim();
    if (!trimmed) return;
    if (!state.notes.includes(trimmed)) {
      onChangeState({ ...state, notes: [...state.notes, trimmed] });
    }
    setNewNote("");
  };

  const handleRemoveNote = (index: number) => {
    onChangeState({
      ...state,
      notes: state.notes.filter((_, idx) => idx !== index),
    });
  };

  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="flex w-72 shrink-0 flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:z-40 max-lg:shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-slate-500 dark:text-slate-400" />
          <h2 className="text-sm font-semibold">Shared Agent State</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close shared state panel"
          className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4 text-sm">
        <div>
          <label
            htmlFor="shared-topic"
            className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Active Topic
          </label>
          <input
            id="shared-topic"
            type="text"
            value={state.topic}
            onChange={(e) =>
              onChangeState({ ...state, topic: e.target.value })
            }
            placeholder="e.g. React Hooks"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 focus:border-slate-400 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
            Assistant Mode
          </span>
          <div className="grid grid-cols-1 gap-1.5">
            {MODES.map((mode) => {
              const active = state.assistant_mode === mode.value;
              return (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() =>
                    onChangeState({ ...state, assistant_mode: mode.value })
                  }
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white dark:border-indigo-500 dark:bg-indigo-600"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <span className="font-medium">{mode.label}</span>
                  <span
                    className={
                      active
                        ? "text-slate-200"
                        : "text-slate-400 dark:text-slate-500"
                    }
                  >
                    {mode.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Pinned Session Notes ({state.notes.length})
            </span>
            {state.notes.length > 0 && (
              <button
                type="button"
                onClick={() => onChangeState({ ...state, notes: [] })}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-red-500"
              >
                <Trash2 className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>

          <div className="flex gap-1.5">
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddNote();
                }
              }}
              placeholder="Add a note..."
              className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-400 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleAddNote}
              disabled={!newNote.trim()}
              aria-label="Add note"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white disabled:opacity-40 dark:bg-indigo-600"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {state.notes.length === 0 ? (
            <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
              No notes yet. Ask the AI to save a takeaway or add one above.
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {state.notes.map((note, idx) => (
                <li
                  key={`${note}-${idx}`}
                  className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  <span className="break-words">{note}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveNote(idx)}
                    aria-label="Remove note"
                    className="shrink-0 text-slate-400 hover:text-red-500"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <div className="flex items-center justify-between">
            <span>Turns in session</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {state.message_count}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
            Synced bi-directionally with Pydantic AI via AG-UI.
          </p>
        </div>
      </div>
    </aside>
    </>
  );
}

