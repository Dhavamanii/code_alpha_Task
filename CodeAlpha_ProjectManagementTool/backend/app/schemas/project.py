from datetime import date, datetime

from pydantic import BaseModel, Field

from app.models.enums import Priority, ProjectStatus


class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str = Field(default="", max_length=2000)
    status: ProjectStatus = ProjectStatus.PLANNING
    priority: Priority = Priority.MEDIUM
    start_date: date | None = None
    deadline: date | None = None
    color: str = "#6366f1"
    member_ids: list[str] = Field(default_factory=list)


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = None
    status: ProjectStatus | None = None
    priority: Priority | None = None
    start_date: date | None = None
    deadline: date | None = None
    color: str | None = None
    owner_id: str | None = None


class ProjectOut(BaseModel):
    id: str
    name: str
    description: str
    status: ProjectStatus
    priority: Priority
    owner_id: str
    start_date: date | None = None
    deadline: date | None = None
    color: str = "#6366f1"
    is_archived: bool = False
    created_at: datetime
    updated_at: datetime
    task_count: int = 0
    completed_task_count: int = 0
    progress: float = 0
    member_count: int = 0


class ProjectMemberAdd(BaseModel):
    user_id: str
    role: str = "member"


class ProjectMemberOut(BaseModel):
    id: str
    project_id: str
    user_id: str
    role: str
    joined_at: datetime
    user: dict | None = None
