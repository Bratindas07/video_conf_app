import uuid

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect
from sqlalchemy import select

from app.core.security import decode_token
from app.db.session import AsyncSessionLocal
from app.models.message import Message
from app.models.user import User
from app.ws.manager import manager

router = APIRouter()


@router.websocket("/ws/rooms/{room_id}")
async def chat_websocket(websocket: WebSocket, room_id: uuid.UUID, token: str = Query(...)):
    payload = decode_token(token)
    if not payload or payload.get("type") != "access":
        await websocket.close(code=4401)
        return

    user_id = payload["sub"]

    async with AsyncSessionLocal() as db:
        user = (await db.execute(select(User).where(User.id == uuid.UUID(user_id)))).scalar_one_or_none()
        if not user:
            await websocket.close(code=4401)
            return

    await manager.connect(str(room_id), user_id, websocket)
    await manager.broadcast(
        str(room_id), {"type": "presence", "user_id": user_id, "status": "online"}, exclude_user_id=user_id
    )

    try:
        while True:
            data = await websocket.receive_json()
            event_type = data.get("type")

            if event_type == "message":
                content = data["content"]
                async with AsyncSessionLocal() as db:
                    message = Message(room_id=room_id, sender_id=uuid.UUID(user_id), content=content)
                    db.add(message)
                    await db.commit()
                    await db.refresh(message)

                await manager.broadcast(
                    str(room_id),
                    {
                        "type": "message",
                        "id": str(message.id),
                        "sender_id": user_id,
                        "content": content,
                        "created_at": message.created_at.isoformat(),
                    },
                )

            elif event_type == "typing":
                await manager.broadcast(
                    str(room_id),
                    {"type": "typing", "user_id": user_id, "is_typing": data.get("is_typing", True)},
                    exclude_user_id=user_id,
                )

    except WebSocketDisconnect:
        manager.disconnect(str(room_id), user_id)
        await manager.broadcast(str(room_id), {"type": "presence", "user_id": user_id, "status": "offline"})
