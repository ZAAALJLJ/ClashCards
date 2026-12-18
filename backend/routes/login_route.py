import time
from collections import deque

import bcrypt
from fastapi import APIRouter, HTTPException, Request

from auth import create_access_token
from config.database import user_collection
from models.user import LoginModel

login_router = APIRouter()

MAX_FAILED_ATTEMPTS = 5
WINDOW_SECONDS = 10 * 60

# (client ip, username) -> times of recent failed logins.
# Kept in memory, so it resets when the server restarts.
_failed: dict[tuple[str, str], deque] = {}


def _recent_failures(key) -> deque:
    attempts = _failed.get(key, deque())
    cutoff = time.monotonic() - WINDOW_SECONDS
    while attempts and attempts[0] < cutoff:
        attempts.popleft()
    if not attempts:
        _failed.pop(key, None)
    return attempts


@login_router.post("/login/")
async def login_user(data: LoginModel, request: Request):
    ip = request.client.host if request.client else "unknown"
    key = (ip, data.username.lower())

    attempts = _recent_failures(key)
    if len(attempts) >= MAX_FAILED_ATTEMPTS:
        wait = int(WINDOW_SECONDS - (time.monotonic() - attempts[0])) // 60 + 1
        raise HTTPException(
            status_code=429,
            detail=f"Too many failed attempts. Try again in {wait} minute(s).",
        )

    user = user_collection.find_one({"username": data.username})
    ok = False
    if user:
        password_bytes = data.password.encode("utf-8")[:72]
        ok = bcrypt.checkpw(password_bytes, user["hashed_password"].encode("utf-8"))

    if not ok:
        _failed.setdefault(key, deque()).append(time.monotonic())
        raise HTTPException(status_code=400, detail="Invalid username or password")

    _failed.pop(key, None)  # a successful login clears the count
    return {
        "message": "Login successful",
        "username": user["username"],
        "email": user["email"],
        "user_id": str(user["_id"]),
        "access_token": create_access_token(str(user["_id"])),
        "token_type": "bearer",
    }