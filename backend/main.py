import os
from dotenv import load_dotenv
load_dotenv(override=True)
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.route import router
from routes.signup_route import signup_router
from routes.websocket import websocket_router
from routes.studyset_route import studyset_router
from routes.login_route import login_router
from routes.user_route import user_router

app = FastAPI()

# Root route to check if API is running
@app.get("/")
async def root():
    return {"message": "ClashCards API is running"}

# Allowed frontend addresses, comma-separated, set in the environment.
# Defaults to the local dev server. In production, set ALLOWED_ORIGINS to your real site,
# e.g. ALLOWED_ORIGINS=https://your-app.vercel.app
origins = [
    o.strip()
    for o in os.environ.get(
        "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,  # we send a bearer token header, not cookies
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
    max_age=3600,
)

app.include_router(websocket_router)
app.include_router(router)
app.include_router(studyset_router)
app.include_router(signup_router)
app.include_router(login_router)
app.include_router(user_router)
