from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.models.enums import ActivityAction
from app.schemas.common import serialize_doc, utcnow
from app.websocket.manager import manager


async def log_activity(
    db: AsyncIOMotorDatabase,
    *,
    project_id: str | ObjectId | None,
    user_id: str | ObjectId,
    action: ActivityAction,
    description: str,
    target_type: str | None = None,
    target_id: str | None = None,
    broadcast_user_ids: list[str] | None = None,
) -> dict:
    doc = {
        "project_id": ObjectId(project_id) if project_id else None,
        "user_id": ObjectId(user_id),
        "action": action.value,
        "description": description,
        "target_type": target_type,
        "target_id": target_id,
        "created_at": utcnow(),
    }
    result = await db.activities.insert_one(doc)
    doc["_id"] = result.inserted_id

    user = await db.users.find_one({"_id": ObjectId(user_id)})
    out = serialize_doc(doc)
    out["user"] = _public_user(user) if user else None

    if broadcast_user_ids:
        await manager.send_to_users(broadcast_user_ids, "activity_created", out)

    return out


def _public_user(user: dict) -> dict:
    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"],
        "avatar_color": user.get("avatar_color", "#6366f1"),
    }
