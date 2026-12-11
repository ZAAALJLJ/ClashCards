from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException

from auth import get_current_user_id
from config.database import flashcard_collection, studyset_collection
from models.flashcard import Flashcard
from schema.schemas import list_flashcard, individual_flashcard

router = APIRouter()


def to_object_id(id: str) -> ObjectId:
    try:
        return ObjectId(id)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=400, detail="Invalid ID format")


def require_studyset_owner(studyset_id: str, user_id: str) -> None:
    studyset = studyset_collection.find_one({"_id": to_object_id(studyset_id)})
    if not studyset:
        raise HTTPException(status_code=404, detail="Study set not found")
    if user_id not in studyset.get("owner_ids", []):
        raise HTTPException(status_code=403, detail="Not allowed")


def get_card_or_404(id: str) -> dict:
    card = flashcard_collection.find_one({"_id": to_object_id(id)})
    if not card:
        raise HTTPException(status_code=404, detail="Flashcard not found")
    return card


@router.get("/")
def read_root():
    return {"message": "Welcome to ClashCards API!"}


@router.get("/flashcards/{studyset_id}")
async def get_cards(studyset_id: str, current_user: str = Depends(get_current_user_id)):
    return list_flashcard(flashcard_collection.find({"studyset_id": studyset_id}))


@router.get("/flashcard/{id}")
async def get_card(id: str, current_user: str = Depends(get_current_user_id)):
    return individual_flashcard(get_card_or_404(id))


@router.post("/flashcards/")
async def create_cards(cards: Flashcard, current_user: str = Depends(get_current_user_id)):
    require_studyset_owner(cards.studyset_id, current_user)
    flashcard_collection.insert_one(cards.model_dump())
    return {"message": "Flashcard created successfully"}


@router.put("/flashcards/{id}/")
async def update_card(id: str, card: Flashcard, current_user: str = Depends(get_current_user_id)):
    existing = get_card_or_404(id)
    require_studyset_owner(existing["studyset_id"], current_user)
    # Only the text can change; a card can't be moved to another study set
    flashcard_collection.update_one(
        {"_id": existing["_id"]},
        {"$set": {"question": card.question, "answer": card.answer}},
    )
    return {"message": "Flashcard updated successfully"}


@router.delete("/flashcards/{id}/")
async def delete_card(id: str, current_user: str = Depends(get_current_user_id)):
    existing = get_card_or_404(id)
    require_studyset_owner(existing["studyset_id"], current_user)
    flashcard_collection.delete_one({"_id": existing["_id"]})
    return {"message": "Flashcard deleted successfully"}