import uuid
from collections import defaultdict

from fastapi import WebSocket


class ConnectionManager:
    """
    Tracks active WebSocket connections per room.
    Single-instance in-memory (fine for a solo/portfolio project on one
    server process). If you ever scale to multiple instances, swap this
    for Redis pub/sub.
    """

    def __init__(self) -> None:
        self.active_connections: dict[str, dict[str, WebSocket]] = defaultdict(dict)

    async def connect(self, room_id: str, user_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections[room_id][user_id] = websocket

    def disconnect(self, room_id: str, user_id: str) -> None:
        self.active_connections[room_id].pop(user_id, None)
        if not self.active_connections[room_id]:
            del self.active_connections[room_id]

    async def broadcast(self, room_id: str, message: dict, exclude_user_id: str | None = None) -> None:
        for user_id, connection in list(self.active_connections.get(room_id, {}).items()):
            if user_id == exclude_user_id:
                continue
            await connection.send_json(message)


manager = ConnectionManager()
