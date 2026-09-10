from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_db
from app.models.enums import ActivityAction, NotificationType, Priority, TaskStatus, UserRole
from app.schemas.common import serialize_doc, utcnow
from app.schemas.task import SubtaskCreate, TaskCreate, TaskMove, TaskUpdate
from app.services.activity_service import log_activity
from app.services.notification_service import create_notification
from app.utils.deps import ensure_project_access, get_current_user, get_project_or_404
from app.websocket.manager import manager

router = APIRouter(tags=["Tasks"])


def _public_user(user: dict | None) -> dict | None:
    if not user:
        return None
    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"],
        "avatar_color": user.get("avatar_color", "#6366f1"),
    }


async def _enrich_task(db: AsyncIOMotorDatabase, task: dict, *, include_subtasks: bool = False) -> dict:
    out = serialize_doc(task)
    comment_count = await db.comments.count_documents({"task_id": task["_id"]})
    subtasks = await db.subtasks.find({"task_id": task["_id"]}).sort("created_at", 1).to_list(length=200)
    out["comment_count"] = comment_count
    out["subtask_total"] = len(subtasks)
    out["subtask_completed"] = sum(1 for s in subtasks if s.get("is_completed"))
    if include_subtasks:
        out["subtasks"] = [serialize_doc(s) for s in subtasks]
    if task.get("assignee_id"):
        assignee = await db.users.find_one({"_id": task["assignee_id"]})
        out["assignee"] = _public_user(assignee)
    else:
        out["assignee"] = None
    return out


async def _get_task_or_404(task_id: str, db: AsyncIOMotorDatabase) -> dict:
    if not ObjectId.is_valid(task_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    task = await db.tasks.find_one({"_id": ObjectId(task_id)})
    if not task:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    return task


async def _project_member_ids(db: AsyncIOMotorDatabase, project_id: ObjectId) -> list[str]:
    return [str(m["user_id"]) async for m in db.project_members.find({"project_id": project_id}, {"user_id": 1})]


@router.get("/api/projects/{project_id}/tasks", response_model=list[dict])
async def list_project_tasks(
    status_filter: TaskStatus | None = Query(default=None, alias="status"),
    priority: Priority | None = Query(default=None),
    assignee_id: str | None = Query(default=None),
    search: str | None = Query(default=None),
    project: dict = Depends(get_project_or_404),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    await ensure_project_access(project, current_user, db)
    query: dict = {"project_id": project["_id"]}
    if status_filter:
        query["status"] = status_filter.value
    if priority:
        query["priority"] = priority.value
    if assignee_id:
        query["assignee_id"] = ObjectId(assignee_id) if ObjectId.is_valid(assignee_id) else None
    if search:
        query["$text"] = {"$search": search}

    tasks = await db.tasks.find(query).sort("position", 1).to_list(length=2000)
    return [await _enrich_task(db, t) for t in tasks]


@router.post("/api/projects/{project_id}/tasks", response_model=dict, status_code=status.HTTP_201_CREATED)
async def create_task(
    payload: TaskCreate,
    project: dict = Depends(get_project_or_404),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    await ensure_project_access(project, current_user, db)

    if payload.assignee_id:
        if not ObjectId.is_valid(payload.assignee_id):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid assignee_id")
        member = await db.project_members.find_one({"project_id": project["_id"], "user_id": ObjectId(payload.assignee_id)})
        if not member and str(project["owner_id"]) != payload.assignee_id:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Assignee must be a project member")

    max_position_doc = await db.tasks.find({"project_id": project["_id"], "status": payload.status.value}).sort("position", -1).limit(1).to_list(1)
    next_position = (max_position_doc[0]["position"] + 1) if max_position_doc else 0

    now = utcnow()
    doc = {
        "project_id": project["_id"],
        "title": payload.title,
        "description": payload.description,
        "status": payload.status.value,
        "priority": payload.priority.value,
        "assignee_id": ObjectId(payload.assignee_id) if payload.assignee_id else None,
        "creator_id": current_user["_id"],
        "due_date": payload.due_date,
        "labels": payload.labels,
        "position": next_position,
        "created_at": now,
        "updated_at": now,
    }
    result = await db.tasks.insert_one(doc)
    doc["_id"] = result.inserted_id

    await log_activity(
        db,
        project_id=project["_id"],
        user_id=current_user["_id"],
        action=ActivityAction.CREATED_TASK,
        description=f"{current_user['name']} created task '{doc['title']}'",
        target_type="task",
        target_id=str(doc["_id"]),
    )

    if payload.assignee_id:
        await create_notification(
            db,
            user_id=payload.assignee_id,
            type=NotificationType.TASK_ASSIGNED,
            title="New task assigned",
            message=f"{current_user['name']} assigned you '{doc['title']}'",
            related_project_id=str(project["_id"]),
            related_task_id=str(doc["_id"]),
            actor_id=current_user["_id"],
        )

    enriched = await _enrich_task(db, doc, include_subtasks=True)
    member_ids = await _project_member_ids(db, project["_id"])
    await manager.send_to_users(member_ids, "task_created", enriched)
    return enriched


@router.get("/api/tasks/mine", response_model=dict)
async def get_my_tasks(db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    tasks = await db.tasks.find({"assignee_id": current_user["_id"]}).sort("due_date", 1).to_list(length=2000)
    enriched = [await _enrich_task(db, t) for t in tasks]

    now = utcnow()
    today = now.date()
    due_today, upcoming, overdue, completed = [], [], [], []
    for t in enriched:
        if t["status"] == "done":
            completed.append(t)
            continue
        due_date = t.get("due_date")
        if not due_date:
            upcoming.append(t)
            continue
        from datetime import datetime as _dt
        d = due_date if isinstance(due_date, _dt) else _dt.fromisoformat(str(due_date).replace("Z", "+00:00"))
        d_date = d.date()
        if d_date < today:
            overdue.append(t)
        elif d_date == today:
            due_today.append(t)
        else:
            upcoming.append(t)

    return {"due_today": due_today, "upcoming": upcoming, "overdue": overdue, "completed": completed, "all": enriched}


@router.get("/api/tasks/{task_id}", response_model=dict)
async def get_task(task_id: str, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    task = await _get_task_or_404(task_id, db)
    project = await db.projects.find_one({"_id": task["project_id"]})
    if project:
        await ensure_project_access(project, current_user, db)
    return await _enrich_task(db, task, include_subtasks=True)


@router.patch("/api/tasks/{task_id}", response_model=dict)
async def update_task(task_id: str, payload: TaskUpdate, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    task = await _get_task_or_404(task_id, db)
    project = await db.projects.find_one({"_id": task["project_id"]})
    if project:
        await ensure_project_access(project, current_user, db)

    updates = payload.model_dump(exclude_unset=True)
    new_assignee = None
    if "assignee_id" in updates:
        new_assignee = updates["assignee_id"]
        updates["assignee_id"] = ObjectId(updates["assignee_id"]) if updates["assignee_id"] else None
    if "status" in updates and updates["status"] is not None:
        updates["status"] = updates["status"].value if hasattr(updates["status"], "value") else updates["status"]
    if "priority" in updates and updates["priority"] is not None:
        updates["priority"] = updates["priority"].value if hasattr(updates["priority"], "value") else updates["priority"]

    was_done = task["status"] == "done"

    if updates:
        updates["updated_at"] = utcnow()
        await db.tasks.update_one({"_id": task["_id"]}, {"$set": updates})

    action = ActivityAction.UPDATED_TASK
    desc = f"{current_user['name']} updated task '{task['title']}'"
    if updates.get("status") == "done" and not was_done:
        action = ActivityAction.COMPLETED_TASK
        desc = f"{current_user['name']} completed task '{task['title']}'"

    await log_activity(
        db, project_id=task["project_id"], user_id=current_user["_id"], action=action, description=desc,
        target_type="task", target_id=str(task["_id"]),
    )

    if new_assignee:
        await create_notification(
            db, user_id=new_assignee, type=NotificationType.TASK_ASSIGNED, title="New task assigned",
            message=f"{current_user['name']} assigned you '{task['title']}'",
            related_project_id=str(task["project_id"]), related_task_id=str(task["_id"]), actor_id=current_user["_id"],
        )

    if action == ActivityAction.COMPLETED_TASK and task.get("assignee_id"):
        await create_notification(
            db, user_id=str(task["assignee_id"]), type=NotificationType.TASK_COMPLETED, title="Task completed",
            message=f"'{task['title']}' was marked as done",
            related_project_id=str(task["project_id"]), related_task_id=str(task["_id"]), actor_id=current_user["_id"],
        )

    updated = await db.tasks.find_one({"_id": task["_id"]})
    enriched = await _enrich_task(db, updated, include_subtasks=True)
    member_ids = await _project_member_ids(db, task["project_id"])
    await manager.send_to_users(member_ids, "task_updated", enriched)
    return enriched


@router.patch("/api/tasks/{task_id}/move", response_model=dict)
async def move_task(task_id: str, payload: TaskMove, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    task = await _get_task_or_404(task_id, db)
    project = await db.projects.find_one({"_id": task["project_id"]})
    if project:
        await ensure_project_access(project, current_user, db)

    await db.tasks.update_one(
        {"_id": task["_id"]},
        {"$set": {"status": payload.status.value, "position": payload.position, "updated_at": utcnow()}},
    )

    if payload.status.value != task["status"]:
        await log_activity(
            db, project_id=task["project_id"], user_id=current_user["_id"], action=ActivityAction.MOVED_TASK,
            description=f"{current_user['name']} moved '{task['title']}' to {payload.status.value.replace('_', ' ').title()}",
            target_type="task", target_id=str(task["_id"]),
        )
        if payload.status.value == "done" and task.get("assignee_id"):
            await create_notification(
                db, user_id=str(task["assignee_id"]), type=NotificationType.TASK_COMPLETED, title="Task completed",
                message=f"'{task['title']}' was marked as done",
                related_project_id=str(task["project_id"]), related_task_id=str(task["_id"]), actor_id=current_user["_id"],
            )

    updated = await db.tasks.find_one({"_id": task["_id"]})
    enriched = await _enrich_task(db, updated)
    member_ids = await _project_member_ids(db, task["project_id"])
    await manager.send_to_users(member_ids, "task_moved", enriched)
    return enriched


@router.delete("/api/tasks/{task_id}")
async def delete_task(task_id: str, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    task = await _get_task_or_404(task_id, db)
    project = await db.projects.find_one({"_id": task["project_id"]})
    if project:
        await ensure_project_access(project, current_user, db)

    await db.comments.delete_many({"task_id": task["_id"]})
    await db.subtasks.delete_many({"task_id": task["_id"]})
    await db.tasks.delete_one({"_id": task["_id"]})

    await log_activity(
        db, project_id=task["project_id"], user_id=current_user["_id"], action=ActivityAction.DELETED_TASK,
        description=f"{current_user['name']} deleted task '{task['title']}'", target_type="task", target_id=task_id,
    )
    member_ids = await _project_member_ids(db, task["project_id"])
    await manager.send_to_users(member_ids, "task_deleted", {"id": task_id, "project_id": str(task["project_id"])})
    return {"message": "Task deleted successfully"}


@router.post("/api/tasks/{task_id}/subtasks", response_model=dict, status_code=status.HTTP_201_CREATED)
async def create_subtask(task_id: str, payload: SubtaskCreate, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    task = await _get_task_or_404(task_id, db)
    now = utcnow()
    doc = {"task_id": task["_id"], "title": payload.title, "is_completed": False, "created_at": now}
    result = await db.subtasks.insert_one(doc)
    doc["_id"] = result.inserted_id

    await log_activity(
        db, project_id=task["project_id"], user_id=current_user["_id"], action=ActivityAction.CREATED_SUBTASK,
        description=f"{current_user['name']} added subtask '{payload.title}' to '{task['title']}'",
        target_type="task", target_id=task_id,
    )

    member_ids = await _project_member_ids(db, task["project_id"])
    updated_task = await db.tasks.find_one({"_id": task["_id"]})
    enriched = await _enrich_task(db, updated_task, include_subtasks=True)
    await manager.send_to_users(member_ids, "task_updated", enriched)
    return serialize_doc(doc)


@router.patch("/api/subtasks/{subtask_id}/toggle", response_model=dict)
async def toggle_subtask(subtask_id: str, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(subtask_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Subtask not found")
    subtask = await db.subtasks.find_one({"_id": ObjectId(subtask_id)})
    if not subtask:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Subtask not found")

    new_value = not subtask.get("is_completed", False)
    await db.subtasks.update_one({"_id": subtask["_id"]}, {"$set": {"is_completed": new_value}})

    task = await db.tasks.find_one({"_id": subtask["task_id"]})
    if task and new_value:
        await log_activity(
            db, project_id=task["project_id"], user_id=current_user["_id"], action=ActivityAction.COMPLETED_SUBTASK,
            description=f"{current_user['name']} completed subtask '{subtask['title']}'",
            target_type="task", target_id=str(task["_id"]),
        )

    if task:
        member_ids = await _project_member_ids(db, task["project_id"])
        enriched = await _enrich_task(db, task, include_subtasks=True)
        await manager.send_to_users(member_ids, "task_updated", enriched)

    updated = await db.subtasks.find_one({"_id": subtask["_id"]})
    return serialize_doc(updated)


@router.delete("/api/subtasks/{subtask_id}")
async def delete_subtask(subtask_id: str, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(subtask_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Subtask not found")
    subtask = await db.subtasks.find_one_and_delete({"_id": ObjectId(subtask_id)})
    if not subtask:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Subtask not found")

    task = await db.tasks.find_one({"_id": subtask["task_id"]})
    if task:
        member_ids = await _project_member_ids(db, task["project_id"])
        enriched = await _enrich_task(db, task, include_subtasks=True)
        await manager.send_to_users(member_ids, "task_updated", enriched)
    return {"message": "Subtask deleted successfully"}
