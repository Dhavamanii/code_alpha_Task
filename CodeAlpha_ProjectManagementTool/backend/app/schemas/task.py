from datetime import datetime

from pydantic import BaseModel, Field

from app.models.enums import Priority, TaskStatus


class SubtaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)


class SubtaskOut(BaseModel):
    id: str
    task_id: str
    title: str
    is_completed: bool = False
    created_at: datetime


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=5000)
    status: TaskStatus = TaskStatus.TODO
    priority: Priority = Priority.MEDIUM
    assignee_id: str | None = None
    due_date: datetime | None = None
    labels: list[str] = Field(default_factory=list)


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    status: TaskStatus | None = None
    priority: Priority | None = None
    assignee_id: str | None = None
    due_date: datetime | None = None
    labels: list[str] | None = None


class TaskMove(BaseModel):
    status: TaskStatus
    position: int = 0


class TaskOut(BaseModel):
    id: str
    project_id: str
    title: str
    description: str
    status: TaskStatus
    priority: Priority
    assignee_id: str | None = None
    creator_id: str
    due_date: datetime | None = None
    labels: list[str] = Field(default_factory=list)
    position: int = 0
    created_at: datetime
    updated_at: datetime
    comment_count: int = 0
    subtask_total: int = 0
    subtask_completed: int = 0
    assignee: dict | None = None
    subtasks: list[SubtaskOut] | None = None
