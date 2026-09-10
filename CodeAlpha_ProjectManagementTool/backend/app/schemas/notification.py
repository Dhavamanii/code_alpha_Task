from datetime import datetime

from pydantic import BaseModel

from app.models.enums import NotificationType


class NotificationOut(BaseModel):
    id: str
    user_id: str
    type: NotificationType
    title: str
    message: str
    related_project_id: str | None = None
    related_task_id: str | None = None
    is_read: bool = False
    created_at: datetime
    actor: dict | None = None
