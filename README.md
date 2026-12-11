## ⚙️ Installation

**Requirements:** Node.js, Python 3.10+, and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

1. Clone the repository

```bash
git clone https://github.com/ZAAALJLJ/ClashCards.git
cd ClashCards
```

2. Create `backend/.env` (this file is git-ignored; never commit it)

```
MONGODB_URI=mongodb+srv://<db_user>:<db_password>@<your-cluster>.mongodb.net/?retryWrites=true&w=majority
JWT_SECRET=<a long random string>
```

- Get `MONGODB_URI` from Atlas: **Connect → Drivers**. Create a database user under **Database Access**, and add your IP under **Network Access**.
- Generate `JWT_SECRET` with:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

3. Install dependencies

```bash
cd frontend
npm run setup
```

This installs:

- Frontend dependencies via npm install
- Backend dependencies via pip install -r ../requirements.txt

4. Start the application

```bash
npm start
```

This runs both the frontend and backend concurrently (FastAPI on http://localhost:8002, Vite on http://localhost:5173) so the API and websocket URLs the app expects are available.

If `npm start` doesn't bring up the backend, run each part in its own terminal:

```bash
cd backend
python -m uvicorn main:app --reload --port 8002
```

```bash
cd frontend
npm run dev
```