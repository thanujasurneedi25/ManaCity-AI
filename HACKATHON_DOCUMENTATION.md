# ManaCity AI – Hackathon Documentation

## Project Title
**ManaCity AI – AI-Powered Smart Civic Issue Reporting and Management System**

## Theme
**Smart Governance, Cities & Infrastructure**

---

## Problem Statement
Urban residents lack a fast, transparent channel to report street-level civic infrastructure problems, while municipal teams struggle with unstructured complaint text, manual departmental misrouting, unprioritized urgent hazards, and duplicate reports for the same incident.

## Problem Description
In traditional civic grievance systems:
1. Citizens frequently select incorrect categories or submit free-text descriptions without structured urgency labels, causing tickets to bounce across municipal wings.
2. Critical safety issues (such as open manholes or burst water mains) sit in the same chronological queue as minor maintenance requests.
3. Multiple residents report the same pothole or streetlight outage using different phrasing, inflating backlogs and duplicating field crew dispatches.
4. Residents receive little feedback after submitting a complaint, eroding trust in municipal responsiveness.

## Proposed Solution
**ManaCity AI** provides a dual-portal smart-city platform combining a responsive React + TypeScript web interface, a role-secured FastAPI + SQLite backend, and a local Python AI triage engine:
- **Citizens** register/sign in, upload evidence photos, preview local AI classification and urgency checks, receive unique tracking IDs, and follow chronological complaint histories.
- **Administrators** access a dedicated dark-navy command console with live SQLite KPIs, Recharts category/priority analytics, AI-assisted classification/priority explanations, TF-IDF potential duplicate alerts, and full override + audit-logging controls.

## Target Users
- **Urban Citizens & Residents**: Individuals reporting road damage, garbage accumulation, drainage blockages, streetlight outages, or water supply failures in their neighborhood.
- **Municipal Administrators & Ward Engineers**: Operations officers triaging citywide queues, validating safety priorities, resolving duplicate reports, and dispatching maintenance crews.

## Key Features
- Separate **Public**, **Citizen**, and **Admin** interfaces with distinct navigation and role-based route protection.
- Secure **Argon2** password hashing and **HS256 JWT** Bearer authentication; public registration strictly creates `citizen` accounts only.
- Validated multipart **image uploads** (JPG, JPEG, PNG, WEBP up to 5 MB) verified by extension, MIME type, and file magic bytes.
- **Local AI Intelligence Engine** (`backend/app/ai_engine/`) with:
  - Rule-based NLP category classification + uncertainty fallback
  - Rule-based priority detection (`Low`, `Medium`, `High`, `Critical`) + explanations
  - Scikit-learn TF-IDF + cosine similarity duplicate detection (flagging without auto-merging/deleting)
- **Human-in-the-loop overrides** preserving original AI suggestions alongside administrator corrections and audit trail entries.

## Technology Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui (Radix UI), Lucide React, Recharts, React Router
- **Backend**: Python 3.13, FastAPI, SQLAlchemy, Pydantic v2, Uvicorn
- **Database**: SQLite (`users`, `complaints`, `complaint_history`)
- **Security**: `PyJWT`, `pwdlib[argon2]`, CORS origin allowlisting, environment-variable configuration
- **AI / NLP**: Python rule-based NLP (`text_preprocessor.py`, `classifier.py`, `priority_detector.py`) + `scikit-learn` `TfidfVectorizer` & `cosine_similarity` (`duplicate_detector.py`)

## AI Implementation Details
1. **Text Normalization (`text_preprocessor.py`)**: Lowercases complaint title and description, strips punctuation, maps common civic synonyms (e.g., `bus stand` → `bus stop`, `big` → `large`, `street lamp` → `streetlight`), and removes stopwords.
2. **Rule-Based NLP Classification (`classifier.py`)**: Evaluates weighted keyword and phrase matches across the 5 civic categories. Computes a matching-strength indicator and matched terms. If text is empty or ambiguous (below confidence threshold or narrow score margin), it returns `predicted_category = None` (`is_uncertain = True`) and preserves the citizen's selected category as fallback. *(This is a deterministic rule-based NLP classifier, not a trained ML model.)*
3. **Rule-Based Priority Detection (`priority_detector.py`)**: Scans for immediate safety/hazard terms (`open manhole`, `burst`, `flooding`, `sparking`), infrastructure disruption terms (`main road`, `bus stop`, `hospital`, `school`), and minor indicators (`faded`, `minor`) to suggest `Low`, `Medium`, `High`, or `Critical` with an explicit explanation. *(This is a deterministic rule-based heuristic, not a trained ML model.)*
4. **TF-IDF + Cosine Similarity Duplicate Detection (`duplicate_detector.py`)**: Uses Scikit-learn `TfidfVectorizer(ngram_range=(1, 2))` and `cosine_similarity` across active complaints in the same category (excluding `Resolved` by default, with an admin option to include resolved historical reports). Applies a modest same-locality boost and flags matches above the similarity threshold with similarity percentages (`0–100%`). Matches are advisory only—records are never auto-merged or deleted.

## Architecture Explanation
- **Client Layer**: React SPA communicates over REST (`fetch`) using `VITE_API_BASE_URL` and attaches `Authorization: Bearer <token>` on protected requests.
- **API & Security Layer**: FastAPI validates Pydantic schemas, enforces JWT decoding in `get_current_user`, and isolates endpoints via `require_citizen` and `require_admin`. Citizen reads verify `complaint.user_id == current_user.id`.
- **AI Triage Layer**: Runs synchronously on `POST /api/complaints` (and on-demand via `POST /api/ai/analyze`), storing both active values (`category`, `priority`) and immutable AI reference fields (`ai_predicted_category`, `ai_confidence`, `ai_suggested_priority`, `similar_complaints_json`).
- **Persistence Layer**: SQLite stores normalized relational data across `users`, `complaints`, and `complaint_history` with foreign-key cascading; uploaded images reside in `backend/app/uploads/` served via `/uploads`.

## Innovation and Impact
- **Zero-Cost Local AI**: Delivers practical civic triage, explainable urgency scoring, and phrasing-tolerant duplicate detection with zero dependency on paid LLM APIs.
- **Human-in-the-Loop Governance**: Preserves citizen fallback and original AI predictions separately from administrator overrides, building accountability and an audit-ready dataset for future supervised ML training.
- **Privacy-Aware Citizen UX**: Citizens only view their own complaints; duplicate notices avoid leaking other citizens' personal information.

## Current Limitations
- Category classification and priority detection rely on curated rule-based keyword/phrase dictionaries rather than a supervised ML model trained on large municipal datasets.
- SQLite and local filesystem uploads (`backend/app/uploads/`) are single-node local storage mechanisms; ephemeral cloud hosts require persistent volumes or managed PostgreSQL + object storage for long-term durability.
- Locations are currently text-based (`locality` + `landmark`) rather than GPS latitude/longitude coordinates.

## Future Scope
- Replace SQLite and local disk storage with PostgreSQL + PostGIS and S3/R2 object storage.
- Train supervised multi-label classification models using accumulated administrator-corrected historical records.
- Add interactive geospatial map clustering, ward-level SLA heatmaps, and automated citizen notifications.

## Team Member Responsibilities
- **Frontend & UI/UX Lead**: Responsive React + TypeScript interface, Tailwind/shadcn components, Recharts admin analytics, role-separated layouts.
- **Backend & Security Lead**: FastAPI REST architecture, SQLite + SQLAlchemy schema, Argon2 + JWT authentication, RBAC guards, secure file uploads.
- **AI & Data Pipeline Lead**: Local NLP preprocessing, rule-based classifier and priority heuristics, Scikit-learn TF-IDF cosine similarity duplicate detection, and unit/integration test suite.
- **QA, Deployment & Documentation Lead**: End-to-end testing, demo seeding (`seed_demo.py`), Vercel/Render deployment configs, and hackathon documentation.

---

## Concise 2-Minute Project Explanation (Pitch Script)
> "Urban residents report thousands of civic issues every month—potholes, overflowing waste, blocked drains, dark streetlights, and burst water mains—yet traditional portals route tickets manually, bury urgent safety hazards in chronological queues, and get clogged with duplicate reports.
>
> **ManaCity AI** solves this with a full-stack smart-city platform built on React, TypeScript, FastAPI, SQLite, and a 100% local Python AI Intelligence Engine.
>
> On the **Citizen Portal**, residents register securely, upload a validated photo of an issue, and can preview AI triage insights before submitting. Immediately upon submission, our backend runs three local intelligence checks: a rule-based NLP classifier that routes across five municipal categories with uncertain-input fallback, a rule-based priority detector that flags critical safety hazards with clear explanations, and a Scikit-learn TF-IDF cosine similarity detector that spots reworded duplicate reports in the same area—without ever auto-deleting a citizen's ticket.
>
> On the **Admin Operations Console**—protected by Argon2 hashing, JWT Bearer tokens, and strict server-side RBAC—municipal officers monitor live KPIs and Recharts analytics, filter by AI-predicted category, priority, or duplicate alerts, override AI suggestions when human judgment differs, and log remarks into an immutable status timeline.
>
> Everything runs locally with zero paid AI APIs, complete automated tests, and deployment configs ready for Vercel and Render—building smarter cities through intelligent, transparent civic solutions."

---

## 10 Evaluator Questions & Technically Accurate Answers

1. **Q: Is your complaint classifier a trained machine learning model?**  
   **A:** No. Our category classifier (`classifier.py`) and priority detector (`priority_detector.py`) are deterministic, rule-based NLP engines using weighted civic keyword/phrase matching and synonym normalization. Duplicate detection (`duplicate_detector.py`), however, uses Scikit-learn's `TfidfVectorizer` and `cosine_similarity`.

2. **Q: Why use rule-based NLP instead of a large language model or paid API?**  
   **A:** Rule-based heuristics run locally in milliseconds at zero API cost, are completely deterministic and explainable (returning exact matched keywords and priority reasons), and do not require external network calls or labeled training datasets on day one.

3. **Q: What happens when a citizen submits a vague or ambiguous complaint description?**  
   **A:** If no category meets the confidence threshold or two categories tie closely, the classifier marks `predicted_category = None` (`is_uncertain = True`) and preserves the citizen's manually selected category as fallback.

4. **Q: How does duplicate detection handle different phrasing for the same issue?**  
   **A:** Before vectorization, `text_preprocessor.py` normalizes synonyms (e.g., `bus stand` → `bus stop`, `big` → `large`, `beside` → `near`). Then `TfidfVectorizer(ngram_range=(1, 2))` and `cosine_similarity` compare active complaints in the same category, applying a modest same-locality boost when locality matches.

5. **Q: Does duplicate detection automatically merge or delete citizen complaints?**  
   **A:** Never. Potential duplicates are flagged with similarity percentages (`Flagged`) for human review. Administrators can confirm (`Confirmed Duplicate`) or dismiss (`Not Duplicate`) them with notes.

6. **Q: How do you prevent citizens from accessing admin endpoints or other citizens' complaints?**  
   **A:** Every protected route uses FastAPI `Depends(...)` guards (`require_admin`, `require_citizen`, `get_current_user`). Admin routes reject citizen JWTs with HTTP `403 Forbidden`, and `GET /api/complaints/{complaint_id}` checks `complaint.user_id == current_user.id` unless the caller has `role == "admin"`.

7. **Q: Can someone register an administrator account through the public registration API?**  
   **A:** No. `POST /api/auth/register` ignores any client role hints and always persists `role = "citizen"`. Administrator accounts can only be provisioned server-side via `backend/init_admin.py`.

8. **Q: How are uploaded photos validated and stored securely?**  
   **A:** `save_uploaded_image` enforces a 5 MB limit, checks allowed extensions (`.jpg`, `.jpeg`, `.png`, `.webp`) and content types, verifies actual file magic bytes (`JPEG`/`PNG`/`WEBP` headers) to block renamed executables, and saves files under UUID filenames in `backend/app/uploads/`.

9. **Q: How do you keep demonstration data separate from real citizen submissions?**  
   **A:** Seeded complaints created by `backend/seed_demo.py` carry `is_demo_data = True` and display a `[Demo Record]` badge in the UI. Real citizen submissions default to `is_demo_data = False`, and `python seed_demo.py --clear` removes only demo rows.

10. **Q: What happens to SQLite and uploaded files if you deploy to Render's free tier?**  
    **A:** Free/ephemeral hosting disks reset on redeploy or spin-down. For persistent cloud production, we document attaching a Render Persistent Disk (`/var/data`) or migrating `DATABASE_URL` to PostgreSQL and uploads to S3/R2 object storage.

---

## Demonstration Sequence (Live Hackathon Walkthrough)
1. **Landing Page (`/`)**: Show tagline, How It Works, and the 5 civic categories.
2. **Citizen Registration (`/login`)**: Register a new resident account (showing password confirmation & automatic redirect to `/citizen`).
3. **AI Triage & Submission (`/report`)**: Enter `"Large pothole near main bus stop"`, intentionally pick `"Garbage Management"`, click **Preview AI Triage & Duplicates** to show AI correcting to `Road Damage` + `High` priority, attach an image, and submit.
4. **Citizen Tracking (`/complaints/MC-2026-...`)**: Show generated ID, uploaded photo, `Pending` status, and initial timeline.
5. **Duplicate Detection**: Submit `"Big pothole beside bus stand"` in the same locality and show the citizen-safe `Similar Issue Notice` without exposing other users' data.
6. **Role Access Test**: Attempt visiting `/admin` while signed in as Citizen → show `403 • Access Restricted`.
7. **Admin Console (`/login` → `/admin`)**: Sign in as Admin, inspect KPIs, Recharts charts, AI predictions + confidence %, filter by **Potential Duplicates Only**, click **Review & AI**, confirm duplicate & update status to `Under Review` with remarks, and verify the updated timeline.
