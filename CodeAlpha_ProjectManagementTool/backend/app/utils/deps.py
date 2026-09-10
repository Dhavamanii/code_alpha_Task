from bson import ObjectId
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_db
from app.models.enums import UserRole
from app.utils.security import decode_token

bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    if credentials is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    try:
        payload = decode_token(credentials.credentials)
    except ValueError as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired token") from exc

    if payload.get("type") != "access":
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token type")

    user_id = payload.get("sub")
    if not user_id or not ObjectId.is_valid(user_id):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token subject")

    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User not found")
    if not user.get("is_active", True):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Account is deactivated")
    return user


def require_roles(*roles: UserRole):
    async def checker(current_user: dict = Depends(get_current_user)) -> dict:
        if current_user["role"] not in [r.value for r in roles]:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have permission to perform this action")
        return current_user

    return checker


async def get_project_or_404(project_id: str, db: AsyncIOMotorDatabase = Depends(get_db)) -> dict:
    if not ObjectId.is_valid(project_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")
    project = await db.projects.find_one({"_id": ObjectId(project_id)})
    if not project:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")
    return project


async def ensure_project_access(project: dict, current_user: dict, db: AsyncIOMotorDatabase) -> None:
    """Admins and the owner always have access; otherwise the user must be a project member."""
    if current_user["role"] == UserRole.ADMIN.value:
        return
    if str(project["owner_id"]) == str(current_user["_id"]):
        return
    member = await db.project_members.find_one(
        {"project_id": project["_id"], "user_id": current_user["_id"]}
    )
    if not member:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have access to this project")


async def ensure_project_manage_permission(project: dict, current_user: dict) -> None:
    """Only ADMIN, the project owner, or a PROJECT_OWNER-role member who owns it can manage a project."""
    if current_user["role"] == UserRole.ADMIN.value:
        return
    if str(project["owner_id"]) == str(current_user["_id"]):
        return
    raise HTTPException(status.HTTP_403_FORBIDDEN, "Only the project owner or an admin can perform this action")
