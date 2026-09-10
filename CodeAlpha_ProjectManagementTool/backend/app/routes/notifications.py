from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_db
from app.schemas.common import serialize_doc
from app.utils.deps import get_current_user

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


async def _enrich(db: AsyncIOMotorDatabase, notif: dict) -> dict:
    out = serialize_doc(notif)
    return out


@router.get("", response_model=list[dict])
async def list_notifications(db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    notifs = await db.notifications.find({"user_id": current_user["_id"]}).sort("created_at", -1).to_list(length=200)
    return [await _enrich(db, n) for n in notifs]


@router.get("/unread-count")
async def unread_count(db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    count = await db.notifications.count_documents({"user_id": current_user["_id"], "is_read": False})
    return {"count": count}


@router.patch("/{notification_id}/read", response_model=dict)
async def mark_read(notification_id: str, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(notification_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Notification not found")
    result = await db.notifications.find_one_and_update(
        {"_id": ObjectId(notification_id), "user_id": current_user["_id"]},
        {"$set": {"is_read": True}},
        return_document=True,
    )
    if not result:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Notification not found")
    return await _enrich(db, result)


@router.patch("/read-all")
async def mark_all_read(db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    await db.notifications.update_many({"user_id": current_user["_id"], "is_read": False}, {"$set": {"is_read": True}})
    return {"message": "All notifications marked as read"}


@router.delete("/{notification_id}")
async def delete_notification(notification_id: str, db: AsyncIOMotorDatabase = Depends(get_db), current_user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(notification_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Notification not found")
    result = await db.notifications.delete_one({"_id": ObjectId(notification_id), "user_id": current_user["_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Notification not found")
    return {"message": "Notification deleted successfully"}
