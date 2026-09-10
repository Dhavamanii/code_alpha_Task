from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.models.enums import NotificationType
from app.schemas.common import serialize_doc, utcnow
from app.websocket.manager import manager


async def create_notification(
    db: AsyncIOMotorDatabase,
    *,
    user_id: str | ObjectId,
    type: NotificationType,
    title: str,
    message: str,
    related_project_id: str | None = None,
    related_task_id: str | None = None,
    actor_id: str | ObjectId | None = None,
) -> dict:
    # Don't notify yourself about your own action
    if actor_id and str(actor_id) == str(user_id):
        return {}

    doc = {
        "user_id": ObjectId(user_id),
        "type": type.value,
        "title": title,
        "message": message,
        "related_project_id": ObjectId(related_project_id) if related_project_id else None,
        "related_task_id": ObjectId(related_task_id) if related_task_id else None,
        "is_read": False,
        "created_at": utcnow(),
    }
    result = await db.notifications.insert_one(doc)
    doc["_id"] = result.inserted_id

    out = serialize_doc(doc)
    if actor_id:
        actor = await db.users.find_one({"_id": ObjectId(actor_id)})
        out["actor"] = (
            {"id": str(actor["_id"]), "name": actor["name"], "avatar_color": actor.get("avatar_color", "#6366f1")}
            if actor
            else None
        )

    await manager.send_to_user(str(user_id), "notification_created", out)
    return out
