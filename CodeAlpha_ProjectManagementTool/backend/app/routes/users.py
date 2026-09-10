from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_db
from app.models.enums import UserRole
from app.schemas.common import serialize_doc, utcnow
from app.schemas.user import PasswordChange, UserOut, UserRoleUpdate, UserUpdate
from app.utils.deps import get_current_user, require_roles
from app.utils.security import hash_password, verify_password

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get("", response_model=list[dict])
async def list_users(db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    users = await db.users.find().sort("name", 1).to_list(length=1000)
    result = []
    for user in users:
        u = serialize_doc(user)
        u.pop("password_hash", None)
        task_count = await db.tasks.count_documents({"assignee_id": user["_id"]})
        project_count = await db.project_members.count_documents({"user_id": user["_id"]})
        u["task_count"] = task_count
        u["project_count"] = project_count
        result.append(u)
    return result


@router.get("/{user_id}", response_model=dict)
async def get_user(user_id: str, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    u = serialize_doc(user)
    u.pop("password_hash", None)
    return u


@router.patch("/me", response_model=UserOut)
async def update_me(payload: UserUpdate, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    if updates:
        updates["updated_at"] = utcnow()
        await db.users.update_one({"_id": current_user["_id"]}, {"$set": updates})
    user = await db.users.find_one({"_id": current_user["_id"]})
    return UserOut(**serialize_doc(user))


@router.post("/me/password")
async def change_password(payload: PasswordChange, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    if not verify_password(payload.current_password, current_user["password_hash"]):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Current password is incorrect")
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"password_hash": hash_password(payload.new_password), "updated_at": utcnow()}},
    )
    return {"message": "Password updated successfully"}


@router.patch("/{user_id}/role", response_model=UserOut)
async def update_user_role(
    user_id: str,
    payload: UserRoleUpdate,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_roles(UserRole.ADMIN)),
):
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    result = await db.users.find_one_and_update(
        {"_id": ObjectId(user_id)},
        {"$set": {"role": payload.role.value, "updated_at": utcnow()}},
        return_document=True,
    )
    if not result:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    return UserOut(**serialize_doc(result))


@router.patch("/{user_id}/deactivate", response_model=UserOut)
async def deactivate_user(
    user_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_roles(UserRole.ADMIN)),
):
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    result = await db.users.find_one_and_update(
        {"_id": ObjectId(user_id)},
        {"$set": {"is_active": False, "updated_at": utcnow()}},
        return_document=True,
    )
    if not result:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    return UserOut(**serialize_doc(result))


@router.patch("/{user_id}/activate", response_model=UserOut)
async def activate_user(
    user_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_roles(UserRole.ADMIN)),
):
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    result = await db.users.find_one_and_update(
        {"_id": ObjectId(user_id)},
        {"$set": {"is_active": True, "updated_at": utcnow()}},
        return_document=True,
    )
    if not result:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    return UserOut(**serialize_doc(result))
