# VConf — Video Conferencing + Chat

Stack: FastAPI · React (Vite) · Tailwind CSS · PostgreSQL · LiveKit (SFU) ·
Framer Motion · anime.js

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
Sign up at https://cloud.livekit.io.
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
