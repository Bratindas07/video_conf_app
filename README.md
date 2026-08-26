# VConf — Video Conferencing + Chat

Stack: FastAPI · React (Vite) · Tailwind CSS · PostgreSQL · LiveKit (SFU) ·
Framer Motion · anime.js

## What's scaffolded so far

**Backend (`/backend`)**
- FastAPI app with async SQLAlchemy + Alembic migrations
- JWT auth (access + refresh tokens), register/login/refresh endpoints
- Google OAuth stub (structure in `app/api/routes/auth.py`, needs your
  Google client ID/secret to finish)
- Models: `User`, `Room`, `RoomParticipant` (host/participant role), `Message`, `CallLog`
- Room endpoints: create room, join room, fetch chat history, issue LiveKit token
- WebSocket chat (`/ws/rooms/{room_id}`): persists messages to Postgres,
  broadcasts to everyone in the room, typing indicators, presence events
- LiveKit token service: encodes room + identity + role-based grants
  (hosts get `room_admin`)

**Frontend (`/frontend`)**
- Vite + React + Tailwind
- Zustand store for auth state (persisted to localStorage)
- Axios client with automatic access-token refresh on 401
- Pages: Login, Register, Dashboard (create/join room), RoomPage (call + chat)
- `RoomPage` uses `@livekit/components-react` for the actual video grid,
  screen share is available out of the box via LiveKit's built-in controls
- `ChatPanel` — WebSocket-driven chat with Framer Motion message
  animations and a typing indicator
- anime.js used for a "connected" pulse effect when the room loads;
  Framer Motion handles page/panel transitions and layout animation —
  keeps the two libraries from overlapping

## Setup

### 1. Postgres
Create a local database (or use a free Railway/Render Postgres instance):
```bash
createdb vconf
```

### 2. Backend
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill in DATABASE_URL, JWT_SECRET_KEY, LIVEKIT_* etc.
alembic revision --autogenerate -m "init"
alembic upgrade head
uvicorn app.main:app --reload
```

### 3. LiveKit
Sign up at https://cloud.livekit.io (free tier is enough for this project).
Grab your API key, secret, and WS URL — drop them into `backend/.env` as
`LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_URL`.

### 4. Frontend
```bash
cd frontend
npm install
# create .env with:
# VITE_API_URL=http://localhost:8000
# VITE_WS_URL=ws://localhost:8000
npm run dev
```

## Not yet built (next steps, in suggested order)
1. Finish Google OAuth callback (Authlib) — stub is in `auth.py`
2. Dashboard: list rooms the user already belongs to (currently create/join only)
3. Call logs: mark `CallLog.started_at`/`ended_at` when a LiveKit room
   webhook fires (LiveKit can POST room-started/room-finished events)
4. Screen share UI polish — LiveKit's `VideoConference` component already
   supports it, but you may want a custom control bar for a better demo
5. Message edit/delete (schema already has `edited_at` on `Message`)
6. Deploy: Postgres + FastAPI on Railway/Render, frontend on Vercel/Netlify
   or same host; set `FRONTEND_ORIGIN` in backend `.env` to your deployed
   frontend URL for CORS
