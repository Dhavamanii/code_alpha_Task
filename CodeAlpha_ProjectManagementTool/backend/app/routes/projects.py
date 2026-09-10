from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_db
from app.models.enums import ActivityAction, NotificationType, Priority, ProjectStatus, UserRole
from app.schemas.common import serialize_doc, utcnow
from app.schemas.project import ProjectCreate, ProjectMemberAdd, ProjectOut, ProjectUpdate
from app.services.activity_service import log_activity
from app.services.notification_service import create_notification
from app.utils.deps import ensure_project_access, ensure_project_manage_permission, get_current_user, get_project_or_404
from app.websocket.manager import manager

router = APIRouter(prefix="/api/projects", tags=["Projects"])


def _public_user(user: dict) -> dict:
    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"],
        "avatar_color": user.get("avatar_color", "#6366f1"),
    }


async def _enrich_project(db: AsyncIOMotorDatabase, project: dict) -> dict:
    project_id = project["_id"]
    task_count = await db.tasks.count_documents({"project_id": project_id})
    completed = await db.tasks.count_documents({"project_id": project_id, "status": "done"})
    member_count = await db.project_members.count_documents({"project_id": project_id})
    progress = round((completed / task_count) * 100, 1) if task_count else 0.0

    out = serialize_doc(project)
    out["task_count"] = task_count
    out["completed_task_count"] = completed
    out["progress"] = progress
    out["member_count"] = member_count
    return out


@router.get("", response_model=list[dict])
async def list_projects(
    search: str | None = Query(default=None),
    status_filter: ProjectStatus | None = Query(default=None, alias="status"),
    priority: Priority | None = Query(default=None),
    sort_by: str = Query(default="updated_at"),
    sort_dir: int = Query(default=-1),
    include_archived: bool = Query(default=False),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    query: dict = {}

    if current_user["role"] != UserRole.ADMIN.value:
        member_project_ids = [
            m["project_id"]
            async for m in db.project_members.find({"user_id": current_user["_id"]}, {"project_id": 1})
        ]
        query["$or"] = [{"owner_id": current_user["_id"]}, {"_id": {"$in": member_project_ids}}]

    if not include_archived:
        query["is_archived"] = {"$ne": True}
    if status_filter:
        query["status"] = status_filter.value
    if priority:
        query["priority"] = priority.value
    if search:
        query["$text"] = {"$search": search}

    cursor = db.projects.find(query).sort(sort_by, sort_dir)
    projects = await cursor.to_list(length=500)
    return [await _enrich_project(db, p) for p in projects]


@router.post("", response_model=dict, status_code=status.HTTP_201_CREATED)
async def create_project(
    payload: ProjectCreate,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    now = utcnow()
    doc = {
        "name": payload.name,
        "description": payload.description,
        "status": payload.status.value,
        "priority": payload.priority.value,
        "owner_id": current_user["_id"],
        "start_date": payload.start_date.isoformat() if payload.start_date else None,
        "deadline": payload.deadline.isoformat() if payload.deadline else None,
        "color": payload.color,
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    result = await db.projects.insert_one(doc)
    doc["_id"] = result.inserted_id

    # Owner is automatically a member
    await db.project_members.insert_one(
        {"project_id": doc["_id"], "user_id": current_user["_id"], "role": "owner", "joined_at": now}
    )

    added_member_ids = []
    for member_id in set(payload.member_ids):
        if not ObjectId.is_valid(member_id) or member_id == str(current_user["_id"]):
            continue
        try:
            await db.project_members.insert_one(
                {"project_id": doc["_id"], "user_id": ObjectId(member_id), "role": "member", "joined_at": now}
            )
            added_member_ids.append(member_id)
            await create_notification(
                db,
                user_id=member_id,
                type=NotificationType.PROJECT_ADDED,
                title="Added to project",
                message=f"{current_user['name']} added you to '{doc['name']}'",
                related_project_id=str(doc["_id"]),
                actor_id=current_user["_id"],
            )
        except Exception:
            pass

    await log_activity(
        db,
        project_id=doc["_id"],
        user_id=current_user["_id"],
        action=ActivityAction.CREATED_PROJECT,
        description=f"{current_user['name']} created project '{doc['name']}'",
        target_type="project",
        target_id=str(doc["_id"]),
        broadcast_user_ids=[str(current_user["_id"]), *added_member_ids],
    )

    await manager.send_to_users(
        [str(current_user["_id"]), *added_member_ids], "project_created", await _enrich_project(db, doc)
    )

    return await _enrich_project(db, doc)


@router.get("/{project_id}", response_model=dict)
async def get_project(
    project: dict = Depends(get_project_or_404),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    await ensure_project_access(project, current_user, db)
    return await _enrich_project(db, project)


@router.patch("/{project_id}", response_model=dict)
async def update_project(
    payload: ProjectUpdate,
    project: dict = Depends(get_project_or_404),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    await ensure_project_manage_permission(project, current_user)

    updates = payload.model_dump(exclude_unset=True)
    for date_field in ("start_date", "deadline"):
        if date_field in updates and updates[date_field] is not None:
            updates[date_field] = updates[date_field].isoformat()
    if "status" in updates and updates["status"] is not None:
        updates["status"] = updates["status"].value if hasattr(updates["status"], "value") else updates["status"]
    if "priority" in updates and updates["priority"] is not None:
        updates["priority"] = updates["priority"].value if hasattr(updates["priority"], "value") else updates["priority"]
    if "owner_id" in updates and updates["owner_id"]:
        if not ObjectId.is_valid(updates["owner_id"]):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid owner_id")
        updates["owner_id"] = ObjectId(updates["owner_id"])

    if updates:
        updates["updated_at"] = utcnow()
        await db.projects.update_one({"_id": project["_id"]}, {"$set": updates})

    await log_activity(
        db,
        project_id=project["_id"],
        user_id=current_user["_id"],
        action=ActivityAction.UPDATED_PROJECT,
        description=f"{current_user['name']} updated project '{project['name']}'",
        target_type="project",
        target_id=str(project["_id"]),
    )

    updated = await db.projects.find_one({"_id": project["_id"]})
    enriched = await _enrich_project(db, updated)

    member_ids = [str(m["user_id"]) async for m in db.project_members.find({"project_id": project["_id"]}, {"user_id": 1})]
    await manager.send_to_users(member_ids, "project_updated", enriched)

    return enriched


@router.delete("/{project_id}")
async def delete_project(
    project: dict = Depends(get_project_or_404),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    await ensure_project_manage_permission(project, current_user)

    task_ids = [t["_id"] async for t in db.tasks.find({"project_id": project["_id"]}, {"_id": 1})]
    await db.comments.delete_many({"task_id": {"$in": task_ids}})
    await db.subtasks.delete_many({"task_id": {"$in": task_ids}})
    await db.tasks.delete_many({"project_id": project["_id"]})
    await db.project_members.delete_many({"project_id": project["_id"]})
    await db.activities.delete_many({"project_id": project["_id"]})
    await db.projects.delete_one({"_id": project["_id"]})

    await manager.broadcast("project_deleted", {"id": str(project["_id"])})
    return {"message": "Project deleted successfully"}


@router.patch("/{project_id}/archive", response_model=dict)
async def archive_project(
    project: dict = Depends(get_project_or_404),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    await ensure_project_manage_permission(project, current_user)
    new_value = not project.get("is_archived", False)
    await db.projects.update_one(
        {"_id": project["_id"]},
        {"$set": {"is_archived": new_value, "status": ProjectStatus.ARCHIVED.value if new_value else ProjectStatus.ACTIVE.value, "updated_at": utcnow()}},
    )
    await log_activity(
        db,
        project_id=project["_id"],
        user_id=current_user["_id"],
        action=ActivityAction.ARCHIVED_PROJECT,
        description=f"{current_user['name']} {'archived' if new_value else 'restored'} project '{project['name']}'",
        target_type="project",
        target_id=str(project["_id"]),
    )
    updated = await db.projects.find_one({"_id": project["_id"]})
    return await _enrich_project(db, updated)


@router.get("/{project_id}/members", response_model=list[dict])
async def list_project_members(
    project: dict = Depends(get_project_or_404),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    await ensure_project_access(project, current_user, db)
    members = await db.project_members.find({"project_id": project["_id"]}).to_list(length=500)
    result = []
    for m in members:
        user = await db.users.find_one({"_id": m["user_id"]})
        item = serialize_doc(m)
        item["user"] = _public_user(user) if user else None
        result.append(item)
    return result


@router.post("/{project_id}/members", response_model=dict, status_code=status.HTTP_201_CREATED)
async def add_project_member(
    payload: ProjectMemberAdd,
    project: dict = Depends(get_project_or_404),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    await ensure_project_manage_permission(project, current_user)
    if not ObjectId.is_valid(payload.user_id):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid user_id")

    user = await db.users.find_one({"_id": ObjectId(payload.user_id)})
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")

    existing = await db.project_members.find_one({"project_id": project["_id"], "user_id": ObjectId(payload.user_id)})
    if existing:
        raise HTTPException(status.HTTP_409_CONFLICT, "User is already a member of this project")

    now = utcnow()
    doc = {"project_id": project["_id"], "user_id": ObjectId(payload.user_id), "role": payload.role, "joined_at": now}
    result = await db.project_members.insert_one(doc)
    doc["_id"] = result.inserted_id

    await create_notification(
        db,
        user_id=payload.user_id,
        type=NotificationType.PROJECT_ADDED,
        title="Added to project",
        message=f"{current_user['name']} added you to '{project['name']}'",
        related_project_id=str(project["_id"]),
        actor_id=current_user["_id"],
    )
    await log_activity(
        db,
        project_id=project["_id"],
        user_id=current_user["_id"],
        action=ActivityAction.ADDED_MEMBER,
        description=f"{current_user['name']} added {user['name']} to '{project['name']}'",
        target_type="project",
        target_id=str(project["_id"]),
        broadcast_user_ids=[payload.user_id],
    )

    out = serialize_doc(doc)
    out["user"] = _public_user(user)
    await manager.send_to_user(payload.user_id, "member_added", {"project_id": str(project["_id"]), "member": out})
    return out


@router.delete("/{project_id}/members/{user_id}")
async def remove_project_member(
    project_id: str,
    user_id: str,
    project: dict = Depends(get_project_or_404),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    await ensure_project_manage_permission(project, current_user)
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid user_id")
    if str(project["owner_id"]) == user_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Cannot remove the project owner")

    result = await db.project_members.delete_one({"project_id": project["_id"], "user_id": ObjectId(user_id)})
    if result.deleted_count == 0:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Member not found")

    await db.tasks.update_many(
        {"project_id": project["_id"], "assignee_id": ObjectId(user_id)}, {"$set": {"assignee_id": None}}
    )

    await create_notification(
        db,
        user_id=user_id,
        type=NotificationType.MEMBER_REMOVED,
        title="Removed from project",
        message=f"You were removed from '{project['name']}'",
        related_project_id=str(project["_id"]),
        actor_id=current_user["_id"],
    )
    await log_activity(
        db,
        project_id=project["_id"],
        user_id=current_user["_id"],
        action=ActivityAction.REMOVED_MEMBER,
        description=f"{current_user['name']} removed a member from '{project['name']}'",
        target_type="project",
        target_id=str(project["_id"]),
    )
    await manager.send_to_user(user_id, "member_removed", {"project_id": str(project["_id"])})
    return {"message": "Member removed successfully"}
