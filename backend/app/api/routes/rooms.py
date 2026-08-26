import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import settings
from app.db.session import get_db
from app.models.message import Message
from app.models.room import Room, RoomParticipant
from app.models.user import User
from app.schemas.room import LiveKitTokenOut, MessageOut, RoomCreate, RoomOut
from app.services.livekit_service import generate_livekit_token

router = APIRouter(prefix="/api/rooms", tags=["rooms"])


@router.post("", response_model=RoomOut, status_code=201)
async def create_room(
    payload: RoomCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    room = Room(name=payload.name, is_group=payload.is_group, created_by=current_user.id)
    db.add(room)
    await db.flush()

    # creator automatically becomes host
    db.add(RoomParticipant(room_id=room.id, user_id=current_user.id, role="host"))
    await db.commit()
    await db.refresh(room)
    return room


@router.post("/{room_id}/join", response_model=RoomOut)
async def join_room(
    room_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    room = (await db.execute(select(Room).where(Room.id == room_id))).scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    existing = await db.execute(
        select(RoomParticipant).where(
            RoomParticipant.room_id == room_id, RoomParticipant.user_id == current_user.id
        )
    )
    if not existing.scalar_one_or_none():
        db.add(RoomParticipant(room_id=room_id, user_id=current_user.id, role="participant"))
        await db.commit()

    return room


@router.get("/{room_id}/livekit-token", response_model=LiveKitTokenOut)
async def get_livekit_token(
    room_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    participant = (
        await db.execute(
            select(RoomParticipant).where(
                RoomParticipant.room_id == room_id, RoomParticipant.user_id == current_user.id
            )
        )
    ).scalar_one_or_none()
    if not participant:
        raise HTTPException(status_code=403, detail="You are not a participant of this room")

    token = generate_livekit_token(
        room_name=str(room_id),
        identity=str(current_user.id),
        name=current_user.name,
        role=participant.role,
    )
    return LiveKitTokenOut(token=token, livekit_url=settings.LIVEKIT_URL, room_name=str(room_id))


@router.get("/{room_id}/messages", response_model=list[MessageOut])
async def get_messages(
    room_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Message).where(Message.room_id == room_id).order_by(Message.created_at.asc())
    )
    return result.scalars().all()
