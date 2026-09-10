import logging

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from app.config import get_settings

logger = logging.getLogger("projectflow.database")

settings = get_settings()


class Database:
    client: AsyncIOMotorClient | None = None
    db: AsyncIOMotorDatabase | None = None


database = Database()


async def connect_to_mongo() -> None:
    database.client = AsyncIOMotorClient(settings.mongo_uri, uuidRepresentation="standard")
    database.db = database.client[settings.mongo_db_name]
    # Verify connection
    await database.client.admin.command("ping")
    await create_indexes()
    logger.info("Connected to MongoDB at %s / db=%s", settings.mongo_uri, settings.mongo_db_name)


async def close_mongo_connection() -> None:
    if database.client:
        database.client.close()
        logger.info("MongoDB connection closed")


def get_db() -> AsyncIOMotorDatabase:
    if database.db is None:
        raise RuntimeError("Database not initialized. Did the app start correctly?")
    return database.db


async def create_indexes() -> None:
    db = database.db
    assert db is not None

    await db.users.create_index("email", unique=True)
    await db.users.create_index("role")

    await db.projects.create_index("owner_id")
    await db.projects.create_index("status")
    await db.projects.create_index([("name", "text"), ("description", "text")])

    await db.project_members.create_index([("project_id", 1), ("user_id", 1)], unique=True)
    await db.project_members.create_index("user_id")

    await db.tasks.create_index("project_id")
    await db.tasks.create_index("assignee_id")
    await db.tasks.create_index("status")
    await db.tasks.create_index("due_date")
    await db.tasks.create_index([("title", "text"), ("description", "text")])

    await db.subtasks.create_index("task_id")

    await db.comments.create_index("task_id")
    await db.comments.create_index("author_id")

    await db.notifications.create_index("user_id")
    await db.notifications.create_index([("user_id", 1), ("is_read", 1)])
    await db.notifications.create_index("created_at")

    await db.activities.create_index("project_id")
    await db.activities.create_index("created_at")
