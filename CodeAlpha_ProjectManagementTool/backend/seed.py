"""Seed script for ProjectFlow.

Populates MongoDB with realistic demo data: an admin, a project owner,
several team members, multiple projects with kanban tasks, subtasks,
comments, notifications, and an activity feed.

Usage:
    python seed.py            # seed (skips if data already exists)
    python seed.py --reset    # wipe all collections first, then seed
"""
import asyncio
import sys
from datetime import datetime, timedelta, timezone

from motor.motor_asyncio import AsyncIOMotorClient

from app.config import get_settings
from app.utils.security import hash_password

settings = get_settings()


def now():
    return datetime.now(timezone.utc)


USERS = [
    {"name": "Alex Morgan", "email": "admin@projectflow.com", "role": "ADMIN", "title": "Head of Engineering", "avatar_color": "#6366f1"},
    {"name": "Jordan Lee", "email": "owner@projectflow.com", "role": "PROJECT_OWNER", "title": "Senior Product Manager", "avatar_color": "#ec4899"},
    {"name": "Sam Rivera", "email": "sam@projectflow.com", "role": "PROJECT_MEMBER", "title": "Frontend Engineer", "avatar_color": "#06b6d4"},
    {"name": "Taylor Chen", "email": "taylor@projectflow.com", "role": "PROJECT_MEMBER", "title": "Backend Engineer", "avatar_color": "#10b981"},
    {"name": "Morgan Diaz", "email": "morgan@projectflow.com", "role": "PROJECT_MEMBER", "title": "UI/UX Designer", "avatar_color": "#f59e0b"},
    {"name": "Casey Kim", "email": "casey@projectflow.com", "role": "PROJECT_OWNER", "title": "Marketing Lead", "avatar_color": "#8b5cf6"},
    {"name": "Riley Patel", "email": "riley@projectflow.com", "role": "PROJECT_MEMBER", "title": "QA Engineer", "avatar_color": "#ef4444"},
]

DEMO_PASSWORD = "Demo@1234"

PROJECT_DEFS = [
    {
        "name": "ProjectFlow Web App",
        "description": "Build and ship the core ProjectFlow SaaS web application, including auth, boards, and real-time collaboration.",
        "status": "active",
        "priority": "high",
        "color": "#6366f1",
        "owner_email": "owner@projectflow.com",
        "members": ["sam@projectflow.com", "taylor@projectflow.com", "morgan@projectflow.com", "riley@projectflow.com"],
        "days_started_ago": 30,
        "days_until_deadline": 25,
        "tasks": [
            ("Design system & component library", "in_progress", "high", "morgan@projectflow.com", ["design", "frontend"], 3),
            ("Set up authentication (JWT + roles)", "done", "urgent", "taylor@projectflow.com", ["backend", "security"], 4),
            ("Kanban board with drag-and-drop", "in_progress", "high", "sam@projectflow.com", ["frontend"], 2),
            ("WebSocket real-time updates", "review", "high", "taylor@projectflow.com", ["backend"], 2),
            ("Task detail modal + comments", "todo", "medium", "sam@projectflow.com", ["frontend"], 3),
            ("Notification system", "todo", "medium", "taylor@projectflow.com", ["backend"], 2),
            ("Mobile responsive pass", "todo", "medium", "morgan@projectflow.com", ["design", "frontend"], 1),
            ("QA test plan for board interactions", "todo", "low", "riley@projectflow.com", ["qa"], 0),
            ("Dashboard analytics charts", "done", "medium", "sam@projectflow.com", ["frontend"], 2),
            ("Deploy staging environment", "done", "high", "taylor@projectflow.com", ["devops"], 0),
        ],
    },
    {
        "name": "Mobile App Launch",
        "description": "Plan and execute the launch of the ProjectFlow companion mobile app on iOS and Android.",
        "status": "planning",
        "priority": "medium",
        "color": "#ec4899",
        "owner_email": "casey@projectflow.com",
        "members": ["morgan@projectflow.com", "riley@projectflow.com", "sam@projectflow.com"],
        "days_started_ago": 5,
        "days_until_deadline": 60,
        "tasks": [
            ("Competitive research", "done", "medium", "casey@projectflow.com", ["research"], 0),
            ("Wireframes for onboarding flow", "in_progress", "high", "morgan@projectflow.com", ["design"], 2),
            ("App store listing copy", "todo", "low", "casey@projectflow.com", ["marketing"], 0),
            ("Push notification strategy", "todo", "medium", "riley@projectflow.com", ["mobile"], 1),
            ("Beta tester recruitment", "todo", "low", "casey@projectflow.com", ["marketing"], 0),
        ],
    },
    {
        "name": "Q3 Marketing Campaign",
        "description": "Cross-channel marketing push for the Q3 product update, covering content, ads, and email.",
        "status": "active",
        "priority": "medium",
        "color": "#10b981",
        "owner_email": "casey@projectflow.com",
        "members": ["riley@projectflow.com"],
        "days_started_ago": 12,
        "days_until_deadline": 10,
        "tasks": [
            ("Content calendar for Q3", "done", "medium", "casey@projectflow.com", ["marketing"], 0),
            ("Landing page redesign", "in_progress", "high", "casey@projectflow.com", ["design", "marketing"], 2),
            ("Email nurture sequence", "review", "medium", "casey@projectflow.com", ["marketing"], 3),
            ("Paid social ad creatives", "todo", "urgent", "riley@projectflow.com", ["marketing", "design"], 0),
        ],
    },
    {
        "name": "Infrastructure Migration",
        "description": "Migrate legacy infrastructure to the new cloud architecture with zero downtime.",
        "status": "on_hold",
        "priority": "urgent",
        "color": "#f59e0b",
        "owner_email": "owner@projectflow.com",
        "members": ["taylor@projectflow.com"],
        "days_started_ago": 45,
        "days_until_deadline": -5,
        "tasks": [
            ("Audit current infrastructure", "done", "high", "taylor@projectflow.com", ["devops"], 0),
            ("Design new architecture diagram", "done", "high", "taylor@projectflow.com", ["devops"], 0),
            ("Migrate database layer", "in_progress", "urgent", "taylor@projectflow.com", ["devops", "backend"], 4),
            ("Load testing", "todo", "medium", "taylor@projectflow.com", ["devops"], 0),
        ],
    },
    {
        "name": "Customer Feedback Portal",
        "description": "Internal tool completed last quarter for collecting and triaging customer feedback.",
        "status": "completed",
        "priority": "low",
        "color": "#3b82f6",
        "owner_email": "owner@projectflow.com",
        "members": ["sam@projectflow.com", "morgan@projectflow.com"],
        "days_started_ago": 90,
        "days_until_deadline": -20,
        "tasks": [
            ("Feedback submission form", "done", "medium", "sam@projectflow.com", ["frontend"], 0),
            ("Admin triage dashboard", "done", "medium", "sam@projectflow.com", ["frontend"], 0),
            ("Design polish", "done", "low", "morgan@projectflow.com", ["design"], 0),
        ],
    },
]

COMMENT_SAMPLES = [
    "Looking good so far! Let's sync on the edge cases tomorrow.",
    "I pushed a fix for this — can you re-test on your end?",
    "@mention we should double check this before the review.",
    "Nice work, this unblocks the next milestone.",
    "Can we bump the priority on this one? It's blocking QA.",
    "Added some notes in the description, let me know if it makes sense.",
]


async def main():
    reset = "--reset" in sys.argv
    client = AsyncIOMotorClient(settings.mongo_uri)
    db = client[settings.mongo_db_name]

    if reset:
        print("Resetting database...")
        for coll in ["users", "projects", "project_members", "tasks", "subtasks", "comments", "notifications", "activities"]:
            await db[coll].delete_many({})
    else:
        existing = await db.users.count_documents({})
        if existing > 0:
            print(f"Database already has {existing} users. Use --reset to wipe and reseed. Aborting.")
            client.close()
            return

    print("Creating users...")
    user_ids = {}
    for u in USERS:
        doc = {
            "name": u["name"],
            "email": u["email"],
            "password_hash": hash_password(DEMO_PASSWORD),
            "role": u["role"],
            "title": u["title"],
            "bio": f"{u['title']} at ProjectFlow.",
            "avatar_color": u["avatar_color"],
            "is_active": True,
            "created_at": now() - timedelta(days=120),
            "updated_at": now() - timedelta(days=120),
        }
        result = await db.users.insert_one(doc)
        user_ids[u["email"]] = result.inserted_id
    print(f"  Created {len(user_ids)} users.")

    total_projects = 0
    total_tasks = 0
    total_comments = 0
    total_notifications = 0
    total_activities = 0
    total_subtasks = 0

    for pdef in PROJECT_DEFS:
        owner_id = user_ids[pdef["owner_email"]]
        start_date = (now() - timedelta(days=pdef["days_started_ago"])).date().isoformat()
        deadline = (now() + timedelta(days=pdef["days_until_deadline"])).date().isoformat()

        project_doc = {
            "name": pdef["name"],
            "description": pdef["description"],
            "status": pdef["status"],
            "priority": pdef["priority"],
            "owner_id": owner_id,
            "start_date": start_date,
            "deadline": deadline,
            "color": pdef["color"],
            "is_archived": False,
            "created_at": now() - timedelta(days=pdef["days_started_ago"]),
            "updated_at": now() - timedelta(days=1),
        }
        presult = await db.projects.insert_one(project_doc)
        project_id = presult.inserted_id
        total_projects += 1

        await db.project_members.insert_one({"project_id": project_id, "user_id": owner_id, "role": "owner", "joined_at": project_doc["created_at"]})
        for email in pdef["members"]:
            await db.project_members.insert_one(
                {"project_id": project_id, "user_id": user_ids[email], "role": "member", "joined_at": project_doc["created_at"]}
            )

        await db.activities.insert_one({
            "project_id": project_id, "user_id": owner_id, "action": "created_project",
            "description": f"{pdef['name'].split()[0]} created project '{pdef['name']}'",
            "target_type": "project", "target_id": str(project_id), "created_at": project_doc["created_at"],
        })
        total_activities += 1

        status_positions = {"todo": 0, "in_progress": 0, "review": 0, "done": 0}
        for idx, (title, status, priority, assignee_email, labels, subtask_count) in enumerate(pdef["tasks"]):
            assignee_id = user_ids.get(assignee_email)
            due_offset = (idx % 10) - 3
            task_doc = {
                "project_id": project_id,
                "title": title,
                "description": f"Detailed description and acceptance criteria for '{title}'.",
                "status": status,
                "priority": priority,
                "assignee_id": assignee_id,
                "creator_id": owner_id,
                "due_date": now() + timedelta(days=due_offset),
                "labels": labels,
                "position": status_positions[status],
                "created_at": now() - timedelta(days=pdef["days_started_ago"] - idx),
                "updated_at": now() - timedelta(hours=idx),
            }
            status_positions[status] += 1
            tresult = await db.tasks.insert_one(task_doc)
            task_id = tresult.inserted_id
            total_tasks += 1

            for si in range(subtask_count):
                await db.subtasks.insert_one({
                    "task_id": task_id, "title": f"Subtask {si + 1} for {title}",
                    "is_completed": si < subtask_count // 2, "created_at": task_doc["created_at"],
                })
                total_subtasks += 1

            await db.activities.insert_one({
                "project_id": project_id, "user_id": owner_id, "action": "created_task",
                "description": f"{USERS[0]['name']} created task '{title}'",
                "target_type": "task", "target_id": str(task_id), "created_at": task_doc["created_at"],
            })
            total_activities += 1

            if idx % 3 == 0 and assignee_id:
                commenter = assignee_id
                comment_doc = {
                    "task_id": task_id, "author_id": commenter,
                    "content": COMMENT_SAMPLES[idx % len(COMMENT_SAMPLES)],
                    "mentions": [], "created_at": now() - timedelta(hours=idx * 2), "updated_at": now() - timedelta(hours=idx * 2),
                }
                await db.comments.insert_one(comment_doc)
                total_comments += 1

                if str(commenter) != str(owner_id):
                    await db.notifications.insert_one({
                        "user_id": owner_id, "type": "task_commented", "title": "New comment",
                        "message": f"Commented on '{title}'", "related_project_id": project_id,
                        "related_task_id": task_id, "is_read": idx % 2 == 0, "created_at": comment_doc["created_at"],
                    })
                    total_notifications += 1

            if assignee_id and str(assignee_id) != str(owner_id):
                await db.notifications.insert_one({
                    "user_id": assignee_id, "type": "task_assigned", "title": "New task assigned",
                    "message": f"You were assigned '{title}'", "related_project_id": project_id,
                    "related_task_id": task_id, "is_read": status == "done", "created_at": task_doc["created_at"],
                })
                total_notifications += 1

            if status == "done" and assignee_id:
                await db.notifications.insert_one({
                    "user_id": assignee_id, "type": "task_completed", "title": "Task completed",
                    "message": f"'{title}' was marked as done", "related_project_id": project_id,
                    "related_task_id": task_id, "is_read": True, "created_at": task_doc["updated_at"],
                })
                total_notifications += 1

        print(f"  Project '{pdef['name']}': {len(pdef['tasks'])} tasks seeded.")

    print()
    print("Seed complete:")
    print(f"  Users:         {len(user_ids)}")
    print(f"  Projects:      {total_projects}")
    print(f"  Tasks:         {total_tasks}")
    print(f"  Subtasks:      {total_subtasks}")
    print(f"  Comments:      {total_comments}")
    print(f"  Notifications: {total_notifications}")
    print(f"  Activities:    {total_activities}")
    print()
    print("Demo accounts (all use password: " + DEMO_PASSWORD + "):")
    for u in USERS:
        print(f"  {u['role']:<16} {u['email']}")

    client.close()


if __name__ == "__main__":
    asyncio.run(main())
