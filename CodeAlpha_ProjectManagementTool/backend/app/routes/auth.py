from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_db
from app.models.enums import UserRole
from app.schemas.common import serialize_doc, utcnow
from app.schemas.user import TokenResponse, UserLogin, UserOut, UserRegister
from app.utils.deps import get_current_user
from app.utils.security import create_access_token, create_refresh_token, decode_token, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

AVATAR_COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#3b82f6"]


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: UserRegister, db: AsyncIOMotorDatabase = Depends(get_db)):
    existing = await db.users.find_one({"email": payload.email.lower()})
    if existing:
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists")

    is_first_user = await db.users.count_documents({}) == 0
    now = utcnow()
    color = AVATAR_COLORS[hash(payload.email) % len(AVATAR_COLORS)]

    doc = {
        "name": payload.name.strip(),
        "email": payload.email.lower(),
        "password_hash": hash_password(payload.password),
        "role": UserRole.ADMIN.value if is_first_user else UserRole.PROJECT_MEMBER.value,
        "title": None,
        "bio": None,
        "avatar_color": color,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    result = await db.users.insert_one(doc)
    doc["_id"] = result.inserted_id

    user_out = UserOut(**serialize_doc(doc))
    access_token = create_access_token(str(result.inserted_id), {"role": doc["role"]})
    refresh_token = create_refresh_token(str(result.inserted_id))

    return TokenResponse(access_token=access_token, refresh_token=refresh_token, user=user_out)


@router.post("/login", response_model=TokenResponse)
async def login(payload: UserLogin, db: AsyncIOMotorDatabase = Depends(get_db)):
    user = await db.users.find_one({"email": payload.email.lower()})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")
    if not user.get("is_active", True):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Account is deactivated")

    user_out = UserOut(**serialize_doc(user))
    access_token = create_access_token(str(user["_id"]), {"role": user["role"]})
    refresh_token = create_refresh_token(str(user["_id"]))

    return TokenResponse(access_token=access_token, refresh_token=refresh_token, user=user_out)


@router.post("/refresh", response_model=TokenResponse)
async def refresh_token_endpoint(refresh_token: str, db: AsyncIOMotorDatabase = Depends(get_db)):
    try:
        payload = decode_token(refresh_token)
    except ValueError as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired refresh token") from exc

    if payload.get("type") != "refresh":
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token type")

    user_id = payload.get("sub")
    if not user_id or not ObjectId.is_valid(user_id):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token")

    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User not found")

    user_out = UserOut(**serialize_doc(user))
    access_token = create_access_token(str(user["_id"]), {"role": user["role"]})
    new_refresh_token = create_refresh_token(str(user["_id"]))
    return TokenResponse(access_token=access_token, refresh_token=new_refresh_token, user=user_out)


@router.get("/me", response_model=UserOut)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserOut(**serialize_doc(current_user))
