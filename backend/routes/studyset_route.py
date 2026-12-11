from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, Query

from auth import get_current_user_id
from config.database import flashcard_collection, studyset_collection
from models.studyset import StudySet
from schema.schemas import list_studyset, individual_studyset

studyset_router = APIRouter()


def to_object_id(id: str) -> ObjectId:
    try:
        return ObjectId(id)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=400, detail="Invalid ID format")


def get_studyset_or_404(id: str) -> dict:
    studyset = studyset_collection.find_one({"_id": to_object_id(id)})
    if not studyset:
        raise HTTPException(status_code=404, detail="Study set not found")
    return studyset


@studyset_router.get("/all_studysets/{id}")
async def list_user_studysets(id: str, current_user: str = Depends(get_current_user_id)):
    # You can only list your own study sets
    if id != current_user:
        raise HTTPException(status_code=403, detail="Not allowed")
    return list_studyset(studyset_collection.find({"owner_ids": id}))


@studyset_router.get("/studysets/{id}")
async def get_studyset(id: str, current_user: str = Depends(get_current_user_id)):
    return individual_studyset(get_studyset_or_404(id))


@studyset_router.post("/studysets/")
async def create_studyset(studyset: StudySet, current_user: str = Depends(get_current_user_id)):
    data = studyset.model_dump()
    data["owner_ids"] = [current_user]  # the owner is always the logged-in user
    result = studyset_collection.insert_one(data)
    return {"id": str(result.inserted_id)}


@studyset_router.delete("/studysets/{id}")
async def delete_studyset(id: str, current_user: str = Depends(get_current_user_id)):
    studyset = get_studyset_or_404(id)
    if current_user not in studyset.get("owner_ids", []):
        raise HTTPException(status_code=403, detail="Not allowed")
    studyset_collection.delete_one({"_id": studyset["_id"]})
    flashcard_collection.delete_many({"studyset_id": id})
    return {"message": "Study set deleted"}


@studyset_router.put("/studysets/{id}")
async def add_owner(
    id: str,
    user_id: str | None = Query(None),
    current_user: str = Depends(get_current_user_id),
):
    # Joining a study set adds YOU as an owner; you can't add someone else
    if user_id is not None and user_id != current_user:
        raise HTTPException(status_code=403, detail="Not allowed")
    studyset = get_studyset_or_404(id)
    studyset_collection.update_one(
        {"_id": studyset["_id"]}, {"$addToSet": {"owner_ids": current_user}}
    )
    return {"message": "Joined study set"}


@studyset_router.put("/studysets/{id}/add-winner")
async def add_winner(
    id: str,
    name: str = Query(...),
    current_user: str = Depends(get_current_user_id),
):
    studyset = get_studyset_or_404(id)
    result = studyset_collection.update_one(
        {"_id": studyset["_id"], "winners.name": name},
        {"$inc": {"winners.$.wins": 1}},
    )
    if result.matched_count == 0:
        studyset_collection.update_one(
            {"_id": studyset["_id"]},
            {"$push": {"winners": {"name": name, "wins": 1}}},
        )
    return {"message": "Winner recorded"}