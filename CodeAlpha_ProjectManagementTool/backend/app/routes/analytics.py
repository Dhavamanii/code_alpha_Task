from datetime import datetime, timedelta, timezone

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_db
from app.models.enums import UserRole
from app.schemas.common import serialize_doc
from app.utils.deps import ensure_project_access, get_current_user, get_project_or_404

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


async def _accessible_project_ids(db: AsyncIOMotorDatabase, current_user: dict) -> dict:
    if current_user["role"] == UserRole.ADMIN.value:
        return {}
    member_project_ids = [m["project_id"] async for m in db.project_members.find({"user_id": current_user["_id"]}, {"project_id": 1})]
    return {"$or": [{"owner_id": current_user["_id"]}, {"_id": {"$in": member_project_ids}}]}


@router.get("/dashboard")
async def dashboard_overview(db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    project_filter = await _accessible_project_ids(db, current_user)
    project_ids = [p["_id"] async for p in db.projects.find(project_filter, {"_id": 1})]

    total_projects = len(project_ids)
    active_projects = await db.projects.count_documents({**project_filter, "status": "active"})
    completed_projects = await db.projects.count_documents({**project_filter, "status": "completed"})

    task_filter = {"project_id": {"$in": project_ids}}
    total_tasks = await db.tasks.count_documents(task_filter)
    completed_tasks = await db.tasks.count_documents({**task_filter, "status": "done"})
    pending_tasks = total_tasks - completed_tasks

    now = datetime.now(timezone.utc)
    overdue_tasks = await db.tasks.count_documents(
        {**task_filter, "status": {"$ne": "done"}, "due_date": {"$lt": now}}
    )

    recent_projects_cursor = db.projects.find(project_filter).sort("updated_at", -1).limit(5)
    recent_projects = [serialize_doc(p) async for p in recent_projects_cursor]

    recent_tasks_cursor = db.tasks.find(task_filter).sort("created_at", -1).limit(6)
    recent_tasks = []
    async for t in recent_tasks_cursor:
        out = serialize_doc(t)
        if t.get("assignee_id"):
            assignee = await db.users.find_one({"_id": t["assignee_id"]})
            out["assignee"] = {"id": str(assignee["_id"]), "name": assignee["name"], "avatar_color": assignee.get("avatar_color")} if assignee else None
        recent_tasks.append(out)

    upcoming_cursor = db.tasks.find(
        {**task_filter, "status": {"$ne": "done"}, "due_date": {"$gte": now, "$lte": now + timedelta(days=14)}}
    ).sort("due_date", 1).limit(8)
    upcoming_deadlines = [serialize_doc(t) async for t in upcoming_cursor]

    activities_cursor = db.activities.find({"project_id": {"$in": project_ids}}).sort("created_at", -1).limit(10)
    recent_activity = []
    async for a in activities_cursor:
        out = serialize_doc(a)
        user = await db.users.find_one({"_id": a["user_id"]})
        out["user"] = {"id": str(user["_id"]), "name": user["name"], "avatar_color": user.get("avatar_color")} if user else None
        recent_activity.append(out)

    unread_notifications = await db.notifications.count_documents({"user_id": current_user["_id"], "is_read": False})

    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "completed_projects": completed_projects,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "pending_tasks": pending_tasks,
        "overdue_tasks": overdue_tasks,
        "recent_projects": recent_projects,
        "recent_tasks": recent_tasks,
        "upcoming_deadlines": upcoming_deadlines,
        "recent_activity": recent_activity,
        "unread_notifications": unread_notifications,
    }


@router.get("/global")
async def global_analytics(db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    project_filter = await _accessible_project_ids(db, current_user)
    project_ids = [p["_id"] async for p in db.projects.find(project_filter, {"_id": 1})]
    task_filter = {"project_id": {"$in": project_ids}}

    by_status = []
    for s in ["todo", "in_progress", "review", "done"]:
        count = await db.tasks.count_documents({**task_filter, "status": s})
        by_status.append({"status": s, "count": count})

    by_priority = []
    for p in ["low", "medium", "high", "urgent"]:
        count = await db.tasks.count_documents({**task_filter, "priority": p})
        by_priority.append({"priority": p, "count": count})

    now = datetime.now(timezone.utc)
    completion_over_time = []
    for i in range(6, -1, -1):
        day_start = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        count = await db.tasks.count_documents({**task_filter, "status": "done", "updated_at": {"$gte": day_start, "$lt": day_end}})
        completion_over_time.append({"date": day_start.strftime("%Y-%m-%d"), "completed": count})

    workload = []
    users = await db.users.find({"is_active": True}).to_list(length=200)
    for u in users:
        assigned = await db.tasks.count_documents({**task_filter, "assignee_id": u["_id"], "status": {"$ne": "done"}})
        if assigned > 0:
            workload.append({"user_id": str(u["_id"]), "name": u["name"], "avatar_color": u.get("avatar_color"), "task_count": assigned})
    workload.sort(key=lambda x: x["task_count"], reverse=True)

    projects = await db.projects.find(project_filter).to_list(length=200)
    project_progress = []
    for p in projects:
        total = await db.tasks.count_documents({"project_id": p["_id"]})
        done = await db.tasks.count_documents({"project_id": p["_id"], "status": "done"})
        project_progress.append({
            "project_id": str(p["_id"]),
            "name": p["name"],
            "progress": round((done / total) * 100, 1) if total else 0,
            "total_tasks": total,
        })

    total_tasks = await db.tasks.count_documents(task_filter)
    completed_tasks = await db.tasks.count_documents({**task_filter, "status": "done"})
    completion_rate = round((completed_tasks / total_tasks) * 100, 1) if total_tasks else 0

    return {
        "completion_rate": completion_rate,
        "tasks_by_status": by_status,
        "tasks_by_priority": by_priority,
        "completion_over_time": completion_over_time,
        "team_workload": workload[:10],
        "project_progress": project_progress,
    }


@router.get("/project/{project_id}")
async def project_analytics(
    project: dict = Depends(get_project_or_404),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    await ensure_project_access(project, current_user, db)
    task_filter = {"project_id": project["_id"]}

    by_status = []
    for s in ["todo", "in_progress", "review", "done"]:
        count = await db.tasks.count_documents({**task_filter, "status": s})
        by_status.append({"status": s, "count": count})

    by_priority = []
    for p in ["low", "medium", "high", "urgent"]:
        count = await db.tasks.count_documents({**task_filter, "priority": p})
        by_priority.append({"priority": p, "count": count})

    members = await db.project_members.find({"project_id": project["_id"]}).to_list(length=200)
    workload = []
    for m in members:
        user = await db.users.find_one({"_id": m["user_id"]})
        if not user:
            continue
        assigned = await db.tasks.count_documents({**task_filter, "assignee_id": user["_id"]})
        done = await db.tasks.count_documents({**task_filter, "assignee_id": user["_id"], "status": "done"})
        workload.append({"user_id": str(user["_id"]), "name": user["name"], "avatar_color": user.get("avatar_color"), "total": assigned, "completed": done})

    total_tasks = await db.tasks.count_documents(task_filter)
    completed_tasks = await db.tasks.count_documents({**task_filter, "status": "done"})
    completion_rate = round((completed_tasks / total_tasks) * 100, 1) if total_tasks else 0

    return {
        "completion_rate": completion_rate,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "tasks_by_status": by_status,
        "tasks_by_priority": by_priority,
        "team_workload": workload,
    }
