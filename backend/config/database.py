import os
from pymongo import MongoClient
from dotenv import load_dotenv
load_dotenv(override=True)
MONGODB_URI = os.environ.get("MONGODB_URI")
if not MONGODB_URI:
    raise RuntimeError("MONGODB_URI environment variable is not set")

client = MongoClient(MONGODB_URI)
db = client.flashcard_db

flashcard_collection = db["flashcards"]
studyset_collection = db["studyset"]
user_collection = db["users"]

# Indexes (safe to run on every startup)
user_collection.create_index("username", unique=True)
user_collection.create_index("email", unique=True)
studyset_collection.create_index("owner_ids")
flashcard_collection.create_index("studyset_id")