from livekit import api

from app.core.config import settings


def generate_livekit_token(
    room_name: str,
    identity: str,
    name: str,
    role: str = "participant",
) -> str:
    """
    Issues a LiveKit access token (JWT) scoped to one room.
    `role` controls grants: hosts get room admin powers (mute others, etc.),
    participants get standard publish/subscribe + screen share.
    """
    grants = api.VideoGrants(
        room_join=True,
        room=room_name,
        can_publish=True,
        can_subscribe=True,
        can_publish_data=True,
        # screen share is just a publish of a "screen_share" track type,
        # already covered by can_publish=True on the client SDK side
    )

    if role == "host":
        grants.room_admin = True
        grants.can_update_own_metadata = True

    token = (
        api.AccessToken(settings.LIVEKIT_API_KEY, settings.LIVEKIT_API_SECRET)
        .with_identity(identity)
        .with_name(name)
        .with_grants(grants)
    )
    return token.to_jwt()
