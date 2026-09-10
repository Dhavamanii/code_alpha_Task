import json
import logging
from collections import defaultdict

from fastapi import WebSocket
from fastapi.encoders import jsonable_encoder

logger = logging.getLogger("projectflow.websocket")


class ConnectionManager:
    """Tracks active WebSocket connections keyed by user_id and allows broadcasting
    events either to specific users or to everyone connected (e.g. project viewers)."""

    def __init__(self) -> None:
        self.active_connections: dict[str, set[WebSocket]] = defaultdict(set)

    async def connect(self, user_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections[user_id].add(websocket)
        logger.info("User %s connected via websocket (%d total connections)", user_id, self.total_connections())

    def disconnect(self, user_id: str, websocket: WebSocket) -> None:
        if user_id in self.active_connections:
            self.active_connections[user_id].discard(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]
        logger.info("User %s disconnected (%d total connections)", user_id, self.total_connections())

    def total_connections(self) -> int:
        return sum(len(conns) for conns in self.active_connections.values())

    async def send_to_user(self, user_id: str, event_type: str, payload: dict) -> None:
        connections = self.active_connections.get(user_id)
        if not connections:
            return
        message = json.dumps({"type": event_type, "data": jsonable_encoder(payload)})
        dead = []
        for ws in connections:
            try:
                await ws.send_text(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            connections.discard(ws)

    async def send_to_users(self, user_ids: list[str], event_type: str, payload: dict) -> None:
        for user_id in set(user_ids):
            await self.send_to_user(user_id, event_type, payload)

    async def broadcast(self, event_type: str, payload: dict) -> None:
        message = json.dumps({"type": event_type, "data": jsonable_encoder(payload)})
        for user_id, connections in list(self.active_connections.items()):
            dead = []
            for ws in connections:
                try:
                    await ws.send_text(message)
                except Exception:
                    dead.append(ws)
            for ws in dead:
                connections.discard(ws)


manager = ConnectionManager()
