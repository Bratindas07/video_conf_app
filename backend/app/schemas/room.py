import uuid
from datetime import datetime

from pydantic import BaseModel


class RoomCreate(BaseModel):
    name: str
    is_group: bool = False


class RoomOut(BaseModel):
    id: uuid.UUID
    name: str
    is_group: bool
    created_by: uuid.UUID
    created_at: datetime

    class Config:
        from_attributes = True


class MessageOut(BaseModel):
    id: uuid.UUID
    room_id: uuid.UUID
    sender_id: uuid.UUID
    content: str
    created_at: datetime
    edited_at: datetime | None = None

    class Config:
        from_attributes = True


class LiveKitTokenOut(BaseModel):
    token: str
    livekit_url: str
    room_name: str
