from datetime import datetime

from pydantic import BaseModel, Field


class CommentCreate(BaseModel):
    content: str = Field(min_length=1, max_length=3000)
    mentions: list[str] = Field(default_factory=list)


class CommentUpdate(BaseModel):
    content: str = Field(min_length=1, max_length=3000)


class CommentOut(BaseModel):
    id: str
    task_id: str
    author_id: str
    content: str
    mentions: list[str] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime
    author: dict | None = None
