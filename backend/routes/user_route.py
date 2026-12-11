from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, Query

from auth import get_current_user_id
from config.database import user_collection

user_router = APIRouter()


def to_object_id(id: str) -> ObjectId:
    try:
        return ObjectId(id)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=400, detail="Invalid ID format")


def require_self(user_id: str, current_user: str) -> None:
    if user_id != current_user:
        raise HTTPException(status_code=403, detail="Not allowed")


def get_user_or_404(user_id: str) -> dict:
    user = user_collection.find_one({"_id": to_object_id(user_id)})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@user_router.get("/users/{id}")
async def get_user_stats(id: str, current_user: str = Depends(get_current_user_id)):
    require_self(id, current_user)
    user = get_user_or_404(id)
    stats = user.get("battle-stats", {})
    average_time = stats.get("average_time", [])
    consistency = stats.get("consistency", [])
    return {
        "wins": stats.get("wins", 0),
        "lose": stats.get("lose", 0),
        "right": stats.get("right", 0),
        "wrong": stats.get("wrong", 0),
        "finish": stats.get("finished_battle", 0),
        "unfinish": stats.get("unfinished_battle", 0),
        "avg": sum(average_time) / len(average_time) if average_time else 0,
        "cons": sum(consistency) / len(consistency) if consistency else 0,
    }


# Any logged-in user may look up a username (needed for leaderboards)
@user_router.get("/users/{id}/username")
async def get_username(id: str, current_user: str = Depends(get_current_user_id)):
    return {"username": get_user_or_404(id).get("username")}


# Email is private: only the owner can read it
@user_router.get("/users/{id}/email")
async def get_email(id: str, current_user: str = Depends(get_current_user_id)):
    require_self(id, current_user)
    return {"email": get_user_or_404(id).get("email")}


def _inc(user_id: str, current_user: str, field: str) -> dict:
    require_self(user_id, current_user)
    user_collection.update_one(
        {"_id": to_object_id(user_id)}, {"$inc": {f"battle-stats.{field}": 1}}
    )
    return {"message": f"{field} updated"}


@user_router.put("/users/{user_id}")
async def add_win(user_id: str, current_user: str = Depends(get_current_user_id)):
    return _inc(user_id, current_user, "wins")


@user_router.put("/users/{user_id}/lose")
async def add_lose(user_id: str, current_user: str = Depends(get_current_user_id)):
    return _inc(user_id, current_user, "lose")


@user_router.put("/users/{user_id}/right")
async def add_right(user_id: str, current_user: str = Depends(get_current_user_id)):
    return _inc(user_id, current_user, "right")


@user_router.put("/users/{user_id}/wrong")
async def add_wrong(user_id: str, current_user: str = Depends(get_current_user_id)):
    return _inc(user_id, current_user, "wrong")


@user_router.put("/users/{user_id}/finished_battle")
async def add_finished(user_id: str, current_user: str = Depends(get_current_user_id)):
    return _inc(user_id, current_user, "finished_battle")


@user_router.put("/users/{user_id}/unfinished_battle")
async def add_unfinished(user_id: str, current_user: str = Depends(get_current_user_id)):
    return _inc(user_id, current_user, "unfinished_battle")


@user_router.put("/users/{user_id}/average_time")
async def add_time(
    user_id: str,
    time: int = Query(...),
    current_user: str = Depends(get_current_user_id),
):
    require_self(user_id, current_user)
    user_collection.update_one(
        {"_id": to_object_id(user_id)}, {"$push": {"battle-stats.average_time": time}}
    )
    return {"message": "average_time updated"}


@user_router.put("/users/{user_id}/consistency")
async def add_correct(
    user_id: str,
    correct: float = Query(...),
    current_user: str = Depends(get_current_user_id),
):
    require_self(user_id, current_user)
    user_collection.update_one(
        {"_id": to_object_id(user_id)}, {"$push": {"battle-stats.consistency": correct}}
    )
    return {"message": "consistency updated"}