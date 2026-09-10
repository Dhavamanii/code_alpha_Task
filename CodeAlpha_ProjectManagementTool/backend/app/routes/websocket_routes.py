import logging

from bson import ObjectId
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.database import get_db
from app.utils.security import decode_token
from app.websocket.manager import manager

router = APIRouter(tags=["WebSocket"])
logger = logging.getLogger("projectflow.websocket_routes")


@router.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    token = websocket.query_params.get("token")
    if token:
        try:
            payload = decode_token(token)
            if payload.get("sub") != user_id:
                await websocket.close(code=4001)
                return
        except ValueError:
            await websocket.close(code=4001)
            return

    if not ObjectId.is_valid(user_id):
        await websocket.close(code=4004)
        return

    db = get_db()
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        await websocket.close(code=4004)
        return

    await manager.connect(user_id, websocket)
    try:
        await manager.send_to_user(user_id, "connected", {"message": "Live connection established"})
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text('{"type": "pong", "data": {}}')
    except WebSocketDisconnect:
        manager.disconnect(user_id, websocket)
    except Exception as exc:
        logger.warning("WebSocket error for user %s: %s", user_id, exc)
        manager.disconnect(user_id, websocket)
