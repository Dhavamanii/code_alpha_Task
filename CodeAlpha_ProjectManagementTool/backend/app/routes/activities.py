from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_db
from app.schemas.common import serialize_doc
from app.utils.deps import get_current_user

router = APIRouter(prefix="/api/activities", tags=["Activities"])


def _public_user(user: dict | None) -> dict | None:
    if not user:
        return None
    return {"id": str(user["_id"]), "name": user["name"], "avatar_color": user.get("avatar_color", "#6366f1")}


@router.get("", response_model=list[dict])
async def list_activities(
    project_id: str | None = Query(default=None),
    limit: int = Query(default=50, le=200),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    query: dict = {}
    if project_id:
        if not ObjectId.is_valid(project_id):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid project_id")
        query["project_id"] = ObjectId(project_id)
    else:
        member_project_ids = [m["project_id"] async for m in db.project_members.find({"user_id": current_user["_id"]}, {"project_id": 1})]
        query["project_id"] = {"$in": member_project_ids}

    activities = await db.activities.find(query).sort("created_at", -1).limit(limit).to_list(length=limit)
    result = []
    for a in activities:
        out = serialize_doc(a)
        user = await db.users.find_one({"_id": a["user_id"]})
        out["user"] = _public_user(user)
        result.append(out)
    return result
