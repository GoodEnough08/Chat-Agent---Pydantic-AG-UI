import os
from typing import Literal
from ag_ui.core import EventType, StateSnapshotEvent
from pydantic_ai import Agent, RunContext, ToolReturn
from pydantic_ai.ui import StateDeps

from .state import ChatState

MODEL_NAME = os.getenv("MODEL_NAME", "google:gemini-3.5-flash-lite")

chat_agent = Agent(
    MODEL_NAME,
    deps_type=StateDeps[ChatState],
    defer_model_check=True,
    instructions=(
        "You are a knowledgeable, friendly AI assistant. "
        "Provide clear, accurate, and well-structured responses. "
        "Respect the user's selected assistant_mode and current topic from shared state. "
        "When the user asks to change the topic, switch assistant mode (helpful, concise, tutor), "
        "or save/clear session notes, call the appropriate shared-state tool."
    ),
)


@chat_agent.instructions
def dynamic_state_instructions(ctx: RunContext[StateDeps[ChatState]]) -> str:
    """Inject current shared state into the agent's system instructions."""
    state = ctx.deps.state
    mode_guidance = {
        "helpful": "Give balanced, thorough, and practical answers.",
        "concise": "Keep answers brief, direct, and to the point.",
        "tutor": "Explain concepts step-by-step like a patient mentor, using simple analogies.",
    }[state.assistant_mode]

    notes_text = ", ".join(state.notes) if state.notes else "None yet"
    return (
        f"Current conversation topic: {state.topic}. "
        f"Assistant mode: {state.assistant_mode} ({mode_guidance}) "
        f"Pinned session notes: {notes_text}."
    )


def _snapshot_metadata(state: ChatState) -> list[StateSnapshotEvent]:
    """Build an AG-UI StateSnapshotEvent so the React UI updates immediately."""
    return [
        StateSnapshotEvent(
            type=EventType.STATE_SNAPSHOT,
            snapshot=state.model_dump(),
        )
    ]


@chat_agent.tool
def set_topic(ctx: RunContext[StateDeps[ChatState]], topic: str) -> ToolReturn:
    """Update the shared conversation topic."""
    ctx.deps.state.topic = topic.strip() or "General"
    return ToolReturn(
        return_value=f"Topic updated to '{ctx.deps.state.topic}'.",
        metadata=_snapshot_metadata(ctx.deps.state),
    )


@chat_agent.tool
def set_assistant_mode(
    ctx: RunContext[StateDeps[ChatState]],
    mode: Literal["helpful", "concise", "tutor"],
) -> ToolReturn:
    """Switch the assistant response style (helpful, concise, or tutor)."""
    ctx.deps.state.assistant_mode = mode
    return ToolReturn(
        return_value=f"Assistant mode switched to '{mode}'.",
        metadata=_snapshot_metadata(ctx.deps.state),
    )


@chat_agent.tool
def add_session_note(ctx: RunContext[StateDeps[ChatState]], note: str) -> ToolReturn:
    """Save a key takeaway or note to the shared session notes list."""
    cleaned = note.strip()
    if cleaned and cleaned not in ctx.deps.state.notes:
        ctx.deps.state.notes.append(cleaned)
    return ToolReturn(
        return_value=f"Saved note: '{cleaned}'.",
        metadata=_snapshot_metadata(ctx.deps.state),
    )


@chat_agent.tool
def clear_session_notes(ctx: RunContext[StateDeps[ChatState]]) -> ToolReturn:
    """Clear all pinned session notes."""
    ctx.deps.state.notes.clear()
    return ToolReturn(
        return_value="Cleared all session notes.",
        metadata=_snapshot_metadata(ctx.deps.state),
    )
