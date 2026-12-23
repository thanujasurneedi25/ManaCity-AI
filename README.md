# ManaCity AI – AI-Powered Smart Civic Issue Reporting and Management System

> **"Building Smarter Cities Through Intelligent Civic Solutions."**  
> Hackathon Theme: **Smart Governance, Cities & Infrastructure**

---

## 1. Project Title
**ManaCity AI – AI-Powered Smart Civic Issue Reporting and Management System**

## 2. Project Overview
ManaCity AI is a full-stack smart-city SaaS platform that connects urban residents with municipal operations teams. Citizens can register, report civic infrastructure issues with photographic evidence, preview automated AI triage insights, and track transparent resolution timelines. Municipal administrators operate in a secured operations console featuring analytics dashboards, role-based access control, AI-assisted classification and priority recommendations, TF-IDF duplicate detection, and audit-logged status workflows.

## 3. Problem Statement
Municipal grievance portals often suffer from unstructured citizen reports, manual misrouting between departments, lack of urgency prioritization, repeated duplicate complaints for the same street-level issue, and poor visibility into resolution progress—leading to delayed repairs and low citizen trust.

## 4. Proposed Solution
ManaCity AI introduces a unified two-portal web architecture backed by FastAPI, SQLite, and a 100% local Python AI Intelligence Engine:
- **Citizen Portal**: Streamlined issue reporting with validated photo uploads, automatic complaint IDs (`MC-YYYY-NNNN`), personal complaint tracking, and transparent status timelines.
- **Admin Operations Console**: Role-protected command center with KPI cards, Recharts analytics, category/priority/duplicate filters, manual override controls, and chronological audit history.
- **Local AI Triage Pipeline**: Automates initial categorization, urgency recommendations, and potential duplicate flagging without external or paid AI APIs.

## 5. Key Features
- **Separated Role-Based Authentication**: Distinct Citizen (register/login) and Administrator login portals backed by Argon2 password hashing (`pwdlib`) and signed JWT Bearer tokens (`PyJWT`).
- **Strict Role & Ownership Enforcement**: Backend dependencies (`require_citizen`, `require_admin`, and owner checks) block citizens from admin endpoints and from viewing other citizens' complaints.
- **Secure Image Uploads**: Accepts `.jpg`, `.jpeg`, `.png`, and `.webp` up to 5 MB with extension, MIME-type, and magic-byte header validation plus UUID filenames.
- **Local AI Intelligence Engine**:
  - Rule-based NLP category classification across 5 civic categories (`Road Damage`, `Garbage Management`, `Drainage Problems`, `Streetlight Issues`, `Water Supply`) with uncertain-input fallback.
  - Rule-based priority detection (`Low`, `Medium`, `High`, `Critical`) with human-readable explanations.
  - Scikit-learn TF-IDF + cosine similarity duplicate detection flagging similar active complaints without auto-merging or deleting records.
- **Admin Overrides & Audit History**: Administrators can correct categories, override priority tiers, confirm/dismiss duplicates, and record remarks in `complaint_history` while preserving original AI outputs.
- **Demo Seed Isolation**: Safe `seed_demo.py` script tags demonstration records (`is_demo_data = True`) with `[Demo Record]` UI badges to separate them from genuine citizen submissions.

## 6. Technology Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui (Radix primitives), Lucide React, Recharts, React Router v7
- **Backend**: Python 3.13, FastAPI, SQLAlchemy ORM, Pydantic v2, Uvicorn
- **Database**: SQLite (`manacity.db`)
- **Security & Auth**: `PyJWT` (HS256 Bearer tokens), `pwdlib[argon2]`, CORS middleware, environment-variable configuration
- **AI / NLP**: Python regex & weighted rule-based NLP + `scikit-learn` (`TfidfVectorizer`, `cosine_similarity`)

## 7. AI Implementation
All AI components run locally inside `backend/app/ai_engine/` with **zero external or paid API calls**:
1. **Text Preprocessing (`text_preprocessor.py`)**: Lowercases text, strips punctuation, normalizes common civic synonyms (e.g., `bus stand` → `bus stop`, `big` → `large`, `street lamp` → `streetlight`), and removes stopwords.
2. **Rule-Based NLP Classification (`classifier.py`)** *(heuristic keyword/phrase engine, not a trained ML model)*: Scores weighted civic phrases across the 5 categories, outputs a matching-strength score and matched keywords, and flags ambiguous descriptions (`predicted_category = None`) to preserve the citizen's selected fallback.
3. **Rule-Based Priority Detection (`priority_detector.py`)** *(heuristic engine, not a trained ML model)*: Evaluates hazard/disruption indicators, affected categories, and minor qualifiers to assign `Low`, `Medium`, `High`, or `Critical` with an explicit explanation.
4. **TF-IDF Duplicate Detection (`duplicate_detector.py`)**: Computes 1–2 gram TF-IDF vectors and cosine similarity (`scikit-learn`) against active complaints in the same category, applying a small same-locality boost when locality names match and surfacing similarity percentages (`0–100%`) without merging or deleting records.

## 8. System Architecture

```mermaid
flowchart LR
    U[Citizen / Admin Browser] -->|React + Vite SPA| FE[Frontend UI]
    FE -->|REST + JWT Bearer| API[FastAPI Backend]
    API --> AUTH[Auth & RBAC Dependencies]
    API --> COMP[Complaints & Admin Routes]
    COMP --> AI[Local AI Intelligence Engine]
    AI --> NLP[Rule-Based NLP Classifier & Priority]
    AI --> TFIDF[Scikit-learn TF-IDF Duplicate Detector]
    COMP --> DB[(SQLite: users, complaints, complaint_history)]
    COMP --> UPL[(Local Uploads /uploads)]
```

### Repository Structure
```text
Manacity AI/
  src/                        # React + TypeScript + Vite frontend (root workspace)
    components/               # Reusable UI, layout, auth guards, & complaint widgets
    context/                  # AuthContext & ComplaintContext
    pages/                    # Landing, Login, CitizenDashboard, ReportIssue, AdminDashboard, ComplaintDetails
    services/                 # FastAPI HTTP client, authService, complaintService
  public/                     # Static assets & civic category SVGs
  backend/
    app/
      ai_engine/              # Local NLP classification, priority, & TF-IDF duplicate detector
      routes/                 # authentication.py, complaints.py, admin.py, ai.py
      uploads/                # Uploaded citizen evidence images
      main.py                 # FastAPI app, CORS, exception handlers, static mount
      models.py               # User, Complaint, ComplaintHistory, AdminOTPCode ORM tables
      database.py             # PostgreSQL / SQLite engine & safe schema migration helper
      email_service.py        # Admin Email OTP delivery (SMTP + prototype fallback)
      schemas.py              # Pydantic request/response contracts
      auth.py                 # Argon2 hashing, OTP HMAC, & JWT token utilities
      dependencies.py         # get_current_user, require_citizen, require_admin
    tests/                    # pytest suites (test_api.py & test_ai_engine.py)
    seed_demo.py              # Idempotent demo seeder (--clear to remove demo rows)
    requirements.txt
    .env.example
  docs/
    DEPLOYMENT.md             # Vercel + Render deployment & storage persistence guide
  screenshots/                # Demo screenshots directory
  HACKATHON_DOCUMENTATION.md  # Pitch, evaluator Q&A, architecture, and demo script
  vercel.json                 # Vercel SPA routing config
  render.yaml                 # Render backend deployment blueprint
  .env.example                # Frontend Vite environment template
  LICENSE                     # MIT License
```

## 9. Installation Instructions

### Prerequisites
- **Node.js** 20+ and **npm**
- **Python** 3.11+ (tested on Python 3.13)

### Setup
1. **Install frontend dependencies** (from project root):
   ```powershell
   npm install
   ```
   Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. **Create Python virtual environment & install backend dependencies**:
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   ```
3. **Configure backend environment**:
   ```powershell
   Copy-Item .env.example .env
   ```
   Edit `backend/.env` to set a strong `SECRET_KEY`, your PostgreSQL `DATABASE_URL` (or keep local SQLite for dev), and optional SMTP settings for live Admin Email OTP delivery.
4. *(Optional for demo)* **Seed realistic demonstration complaints**:
   ```powershell
   .\.venv\Scripts\python.exe seed_demo.py
   ```
   *(To clear only seeded demo records later: `.\.venv\Scripts\python.exe seed_demo.py --clear`)*

## 10. How to Run the Frontend
From the project root:
```powershell
npm run dev -- --port 5173 --strictPort
```
Open `http://localhost:5173/` in your browser.

To create a production build:
```powershell
npm run build
```

## 11. How to Run the Backend
From `backend/`:
```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
- Health endpoint: `http://127.0.0.1:8000/api/health`
- Interactive Swagger docs: `http://127.0.0.1:8000/docs`

### Running Automated Tests
From `backend/`:
```powershell
.\.venv\Scripts\python.exe -m pytest -v
```

## 12. API Documentation

| Endpoint | Method | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | Public | Backend health check |
| `/api/auth/register` | `POST` | Public | Register a new citizen account (`role="citizen"` forced) |
| `/api/auth/login` | `POST` | Public | Citizen or Admin login with portal role verification |
| `/api/auth/admin/setup/request-otp` | `POST` | Public | Send 6-digit verification OTP for first-time Admin setup |
| `/api/auth/admin/setup/verify` | `POST` | Public | Verify Admin setup OTP, set password, and issue Admin JWT |
| `/api/auth/admin/forgot-password/request-otp` | `POST` | Public | Send 6-digit OTP to reset a forgotten Admin password |
| `/api/auth/admin/forgot-password/verify` | `POST` | Public | Verify reset OTP and update Admin password |
| `/api/auth/me` | `GET` | Authenticated | Fetch current user profile |
| `/api/ai/analyze` | `POST` | Authenticated | Preview AI category, priority, and duplicate matches |
| `/api/complaints` | `POST` | Citizen | Submit complaint + optional image upload (`multipart/form-data`) |
| `/api/complaints/my` | `GET` | Citizen | List only the authenticated citizen's complaints |
| `/api/complaints/{complaint_id}` | `GET` | Owner / Admin | View complaint details & history timeline |
| `/api/admin/complaints` | `GET` | Admin | List/filter all complaints (`category`, `ai_category`, `status`, `priority`, `potential_duplicates`, `search`) |
| `/api/admin/dashboard/stats` | `GET` | Admin | Real-time KPI summary counts from SQLite |
| `/api/admin/analytics` | `GET` | Admin | Category, status, and priority chart distributions |
| `/api/admin/complaints/{complaint_id}/status` | `PATCH` | Admin | Update status, override category/priority, confirm/dismiss duplicates, add remarks |
| `/api/admin/complaints/{complaint_id}/duplicates` | `GET` | Admin | Inspect TF-IDF matches including resolved historical complaints |

## 13. Demo Workflow
1. Open the **Landing Page** (`/`) and explore the civic workflow and categories.
2. Click **Login** (`/login`) → **Register Account** to create a Citizen account, automatically redirecting to **My Citizen Dashboard** (`/citizen`).
3. Click **Submit New Complaint** (`/report`), enter an issue description, click **Preview AI Triage & Duplicates** to inspect live AI classification & priority reasoning, attach an optional photo, and submit.
4. Receive a generated complaint ID (`MC-2026-1001+`), view the complaint in **My Complaints**, and track its **Status Timeline**.
5. Submit a reworded complaint in the same locality to observe the citizen-safe **Similar Issue Notice**.
6. Sign out, sign in via **Admin Login** (`/login`), and open the **Admin Dashboard** (`/admin`) to inspect KPIs, Recharts analytics, AI predictions, duplicate alerts, filters, and status/override updates.

## 14. Future Improvements
- Migrate SQLite to managed PostgreSQL and store uploaded photos in S3-compatible object storage for multi-instance cloud scaling.
- Train supervised text/image models on labeled municipal historical archives once sufficient real-world ground-truth data accumulates.
- Add interactive map clustering (GIS coordinates / ward heatmaps) and automated email/SMS status notifications.

## 15. Team Information
- **Project**: ManaCity AI
- **Track**: Smart Governance, Cities & Infrastructure
- **Roles**: Full-Stack Engineering, AI/NLP Triage Pipeline, UI/UX & Accessibility, QA & Deployment Readiness (see [HACKATHON_DOCUMENTATION.md](./HACKATHON_DOCUMENTATION.md)).

---

*Deployment instructions for Vercel and Render are available in [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md). License: [MIT](./LICENSE).*
