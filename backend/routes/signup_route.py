from fastapi import APIRouter, HTTPException

from config.database import user_collection
from models.user import User
from pymongo.errors import DuplicateKeyError

signup_router = APIRouter()


@signup_router.post("/signup/", status_code=201)
async def create_user(user: User):
    username = user.credentials.username
    email = user.credentials.email

    if user_collection.find_one({"username": username}):
        raise HTTPException(status_code=400, detail="Username already exists")
    if user_collection.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")

    password = user.credentials.password
    if len(password.encode("utf-8")) > 72:
        raise HTTPException(status_code=400, detail="Password cannot be longer than 72 bytes")
    user.credentials.set_password(password)

    user_data = {
        "username": username,
        "email": email,
        "hashed_password": user.credentials.hashed_password,
        "created_at": user.created_at,
        # Same shape the stats routes read and update
        "battle-stats": user.battle_stats.model_dump(),
    }
    try:
        result = user_collection.insert_one(user_data)
    except DuplicateKeyError:
        raise HTTPException(status_code=400, detail="Username or email already exists")

    return {
        "message": "User created successfully",
        "user_id": str(result.inserted_id),
        "username": username,
        "email": email,
    }