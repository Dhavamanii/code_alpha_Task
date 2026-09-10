from datetime import datetime

from pydantic import BaseModel

from app.models.enums import ActivityAction


class ActivityOut(BaseModel):
    id: str
    project_id: str | None = None
    user_id: str
    action: ActivityAction
    description: str
    target_type: str | None = None
    target_id: str | None = None
    created_at: datetime
    user: dict | None = None
