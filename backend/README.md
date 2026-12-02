# ManaCity AI – Phase 2 Backend (FastAPI + SQLite)

Backend REST API for **ManaCity AI – Smart Civic Issue Reporting and Management System**, built with Python, FastAPI, SQLAlchemy, SQLite, JWT authentication, and Argon2 password hashing.

## Project Structure

```text
backend/
  app/
    main.py                 # FastAPI entrypoint, CORS, static /uploads mount, lifespan DB init
    config.py               # Environment settings loader
    database.py             # SQLAlchemy SQLite engine & session dependency
    models.py               # User, Complaint, ComplaintHistory ORM models
    schemas.py              # Pydantic request/response contracts
    auth.py                 # Password hashing & JWT encoding/decoding
    dependencies.py         # get_current_user, require_citizen, require_admin
    routes/
      authentication.py     # /api/auth/register, /api/auth/login, /api/auth/me
      complaints.py         # /api/complaints, /api/complaints/my, /api/complaints/{complaint_id}
      admin.py              # /api/admin/complaints, /stats, /status, /duplicates, /analytics
      ai.py                 # /api/ai/analyze (on-demand local AI preview)
    ai_engine/              # Local NLP, rule-based priority, & Scikit-learn TF-IDF duplicate engine
    uploads/                # Validated uploaded image files
  tests/
    test_api.py             # Automated pytest suite for all 10 auth/CRUD/RBAC workflows
    test_ai_engine.py       # Unit & integration tests for classification, priority, & TF-IDF duplicates
  init_admin.py             # Secure CLI script to create/update the Admin account
  requirements.txt
  .env.example
  README.md
```

## Setup & Installation

1. **Create and activate a virtual environment** (inside `backend/`):

   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```

2. **Install dependencies**:

   ```powershell
   pip install -r requirements.txt
   ```

3. **Configure environment variables**:

   Copy `.env.example` to `.env` and set a strong `SECRET_KEY` and admin initialization variables:

   ```powershell
   Copy-Item .env.example .env
   ```

4. **Initialize SQLite database & create the Administrator account**:

   ```powershell
   python init_admin.py
   ```

   If `ADMIN_INIT_EMAIL` / `ADMIN_INIT_PASSWORD` are not set in `.env`, the script securely prompts for them interactively. Public registration (`/api/auth/register`) always creates `citizen` accounts only.

5. **Run the FastAPI server**:

   ```powershell
   uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```

   Interactive API docs are available at `http://127.0.0.1:8000/docs`.

6. **Run the React frontend** (from the project root):

   ```powershell
   npm run dev
   ```

## Running Automated Backend Tests

```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```
