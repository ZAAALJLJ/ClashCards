import json

import jwt
from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

from auth import ALGORITHM, JWT_SECRET
from config.database import flashcard_collection
websocket_router = APIRouter()

# Each correct answer is worth 10 points, so a score can't jump by more than this
MAX_SCORE_STEP = 10


class Room:
    def __init__(self):
        self.connections: dict[str, WebSocket] = {}
        self.ready: dict[str, bool] = {}
        self.scores: dict[str, int] = {}
        self.locked = False  # True once the battle has started
        self.max_score = 0  # a perfect score for this deck
        self.finished: set[str] = set()  # players who answered every card
        self.over = False  # True once everyone has finished


class ConnectionManager:
    def __init__(self):
        self.rooms: dict[str, Room] = {}

    async def broadcast(self, room_id: str, message: str):
        room = self.rooms.get(room_id)
        if not room:
            return
        for client_id, ws in list(room.connections.items()):
            try:
                await ws.send_text(message)
            except Exception:
                # Dead connection: drop it so it can't block the room
                room.connections.pop(client_id, None)
                room.ready.pop(client_id, None)

    async def connect(self, websocket: WebSocket, room_id: str, client_id: str) -> bool:
        await websocket.accept()
        room = self.rooms.get(room_id)

        if room and room.locked and client_id not in room.connections:
            await websocket.send_text(json.dumps({"error": "Battle already started"}))
            await websocket.close()
            return False

        if room is None:
            room = self.rooms[room_id] = Room()

        room.connections[client_id] = websocket
        room.ready.setdefault(client_id, False)
        room.scores.setdefault(client_id, 0)

        await self.broadcast(room_id, json.dumps({"player_count": str(len(room.connections))}))
        return True

    async def disconnect(self, room_id: str, client_id: str, websocket: WebSocket):
        room = self.rooms.get(room_id)
        if not room:
            return

        # Only remove if this is still the active connection for this player
        if room.connections.get(client_id) is websocket:
            del room.connections[client_id]
            room.ready.pop(client_id, None)
            room.finished.discard(client_id)

        if not room.connections:
            del self.rooms[room_id]
            return

        await self.broadcast(room_id, f"Client {client_id} has left")
        await self.broadcast(room_id, json.dumps({"player_count": str(len(room.connections))}))
        # If everyone still here is already ready, don't leave them waiting
        await self.check_all_ready(room_id)
        # If the players still here have all finished, end the battle
        await self.check_all_finished(room_id)

    async def mark_ready(self, room_id: str, client_id: str):
        room = self.rooms.get(room_id)
        if not room or room.locked or client_id not in room.connections:
            return
        room.ready[client_id] = True
        await self.check_all_ready(room_id)

    async def check_all_ready(self, room_id: str):
        room = self.rooms.get(room_id)
        if not room or room.locked or not room.connections:
            return
        if all(room.ready.get(c, False) for c in room.connections):
            room.locked = True
            studyset_id = room_id.rsplit(":", 1)[-1]
            card_count = flashcard_collection.count_documents({"studyset_id": studyset_id})
            room.max_score = card_count * MAX_SCORE_STEP
            ready_ids = [c for c in room.connections if room.ready.get(c)]
            await self.broadcast(room_id, "All players ready")
            await self.broadcast(room_id, json.dumps({"ready_clients": ready_ids}))

    async def mark_finished(self, room_id: str, client_id: str):
        room = self.rooms.get(room_id)
        if not room or not room.locked or client_id not in room.connections:
            return
        room.finished.add(client_id)
        await self.check_all_finished(room_id)

    async def check_all_finished(self, room_id: str):
        room = self.rooms.get(room_id)
        if not room or not room.locked or room.over or not room.connections:
            return
        if all(c in room.finished for c in room.connections):
            room.over = True
            await self.broadcast(room_id, json.dumps({"battle_finished": True}))

    async def submit_score(self, room_id: str, client_id: str, score):
            room = self.rooms.get(room_id)
            if not room or not room.locked:
                return  # scores only count once the battle has started
            if not isinstance(score, int) or isinstance(score, bool):
                return
            last = room.scores.get(client_id, 0)
            if score <= last:
                return
            # No jump bigger than one answer, and never above a perfect score
            score = min(score, last + MAX_SCORE_STEP, room.max_score)
            if score <= last:
                return
            room.scores[client_id] = score
            await self.broadcast(room_id, json.dumps({"name": client_id, "updated_score": score}))

manager = ConnectionManager()



def token_matches_client(token: str | None, client_id: str) -> bool:
    """True only if the token is valid and belongs to this client_id."""
    if not token:
        return False
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        return False
    return payload.get("sub") == client_id

@websocket_router.websocket("/ws/{battle_id}/{client_id}/{studyset_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    battle_id: str,
    client_id: str,
    studyset_id: str,
    token: str | None = Query(None),
):
    # Only a logged-in user can join, and only as themselves
    if not token_matches_client(token, client_id):
        await websocket.close(code=1008)
        return

    room_id = f"{battle_id}:{studyset_id}"

    if not await manager.connect(websocket, room_id, client_id):
        return

    try:
        while True:
            data = await websocket.receive_text()

            if data == "ready":
                await manager.mark_ready(room_id, client_id)
                continue

            if data == "finished":
                await manager.mark_finished(room_id, client_id)
                continue

            try:
                parsed = json.loads(data)
            except json.JSONDecodeError:
                continue  # ignore garbage instead of crashing

            if isinstance(parsed, dict):
                await manager.submit_score(room_id, client_id, parsed.get("score"))
    except WebSocketDisconnect:
        pass
    finally:
        await manager.disconnect(room_id, client_id, websocket)