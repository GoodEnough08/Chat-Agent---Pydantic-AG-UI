from typing import Literal
from pydantic import BaseModel, Field


class ChatState(BaseModel):
    """Shared state synchronized between the React frontend and Pydantic AI agent."""

    topic: str = Field(
        default="General",
        description="Current conversation topic or focus area.",
    )
    assistant_mode: Literal["helpful", "concise", "tutor"] = Field(
        default="helpful",
        description="Response style selected by the user or agent.",
    )
    notes: list[str] = Field(
        default_factory=list,
        description="Key takeaways or pinned notes from the conversation.",
    )
    message_count: int = Field(
        default=0,
        description="Number of turns tracked in the shared session state.",
    )

