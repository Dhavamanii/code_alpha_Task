import re

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_db
from app.models.enums import ActivityAction, NotificationType
from app.schemas.comment import CommentCreate, CommentUpdate
from app.schemas.common import serialize_doc, utcnow
from app.services.activity_service import log_activity
from app.services.notification_service import create_notification
from app.utils.deps import get_current_user
from app.websocket.manager import manager

router = APIRouter(tags=["Comments"])


def _public_user(user: dict | None) -> dict | None:
    if not user:
        return None
    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"],
        "avatar_color": user.get("avatar_color", "#6366f1"),
    }


async def _get_task_or_404(task_id: str, db: AsyncIOMotorDatabase) -> dict:
    if not ObjectId.is_valid(task_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    task = await db.tasks.find_one({"_id": ObjectId(task_id)})
    if not task:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    return task


async def _project_member_ids(db: AsyncIOMotorDatabase, project_id: ObjectId) -> list[str]:
    return [str(m["user_id"]) async for m in db.project_members.find({"project_id": project_id}, {"user_id": 1})]


@router.get("/api/tasks/{task_id}/comments", response_model=list[dict])
async def list_comments(task_id: str, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    task = await _get_task_or_404(task_id, db)
    comments = await db.comments.find({"task_id": task["_id"]}).sort("created_at", 1).to_list(length=1000)
    result = []
    for c in comments:
        out = serialize_doc(c)
        author = await db.users.find_one({"_id": c["author_id"]})
        out["author"] = _public_user(author)
        result.append(out)
    return result


@router.post("/api/tasks/{task_id}/comments", response_model=dict, status_code=status.HTTP_201_CREATED)
async def create_comment(task_id: str, payload: CommentCreate, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    task = await _get_task_or_404(task_id, db)
    now = utcnow()

    mentioned_names = re.findall(r"@(\w+)", payload.content)

    doc = {
        "task_id": task["_id"],
        "author_id": current_user["_id"],
        "content": payload.content,
        "mentions": payload.mentions,
        "created_at": now,
        "updated_at": now,
    }
    result = await db.comments.insert_one(doc)
    doc["_id"] = result.inserted_id

    out = serialize_doc(doc)
    out["author"] = _public_user(current_user)

    await log_activity(
        db, project_id=task["project_id"], user_id=current_user["_id"], action=ActivityAction.COMMENTED,
        description=f"{current_user['name']} commented on '{task['title']}'",
        target_type="task", target_id=task_id,
    )

    if task.get("assignee_id"):
        await create_notification(
            db, user_id=str(task["assignee_id"]), type=NotificationType.TASK_COMMENTED, title="New comment",
            message=f"{current_user['name']} commented on '{task['title']}'",
            related_project_id=str(task["project_id"]), related_task_id=task_id, actor_id=current_user["_id"],
        )

    for mention_id in payload.mentions:
        if ObjectId.is_valid(mention_id):
            await create_notification(
                db, user_id=mention_id, type=NotificationType.TASK_MENTIONED, title="You were mentioned",
                message=f"{current_user['name']} mentioned you in '{task['title']}'",
                related_project_id=str(task["project_id"]), related_task_id=task_id, actor_id=current_user["_id"],
            )

    member_ids = await _project_member_ids(db, task["project_id"])
    await manager.send_to_users(member_ids, "comment_added", out)
    return out


@router.patch("/api/comments/{comment_id}", response_model=dict)
async def update_comment(comment_id: str, payload: CommentUpdate, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(comment_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Comment not found")
    comment = await db.comments.find_one({"_id": ObjectId(comment_id)})
    if not comment:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Comment not found")
    if str(comment["author_id"]) != str(current_user["_id"]):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You can only edit your own comments")

    await db.comments.update_one({"_id": comment["_id"]}, {"$set": {"content": payload.content, "updated_at": utcnow()}})
    updated = await db.comments.find_one({"_id": comment["_id"]})
    out = serialize_doc(updated)
    out["author"] = _public_user(current_user)

    task = await db.tasks.find_one({"_id": comment["task_id"]})
    if task:
        member_ids = await _project_member_ids(db, task["project_id"])
        await manager.send_to_users(member_ids, "comment_updated", out)
    return out


@router.delete("/api/comments/{comment_id}")
async def delete_comment(comment_id: str, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(comment_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Comment not found")
    comment = await db.comments.find_one({"_id": ObjectId(comment_id)})
    if not comment:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Comment not found")
    if str(comment["author_id"]) != str(current_user["_id"]) and current_user["role"] != "ADMIN":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You can only delete your own comments")

    await db.comments.delete_one({"_id": comment["_id"]})

    task = await db.tasks.find_one({"_id": comment["task_id"]})
    if task:
        member_ids = await _project_member_ids(db, task["project_id"])
        await manager.send_to_users(member_ids, "comment_deleted", {"id": comment_id, "task_id": str(comment["task_id"])})
    return {"message": "Comment deleted successfully"}
