# ManaCity AI – Deployment Guide (Vercel + Render + PostgreSQL)

This guide explains how to deploy the **React + Vite** frontend to **Vercel**, deploy the **Python + FastAPI** backend to **Render**, and connect a persistent **PostgreSQL** database for citizen complaints and administrator accounts.

---

## 1. Persistent Database & Storage Configuration

ManaCity AI supports **PostgreSQL** (recommended for production via **Neon**, **Supabase**, or **Render PostgreSQL**) and falls back to **SQLite** (`backend/manacity.db`) for local development.

- On ephemeral hosting disks (such as Render's free tier without a persistent database), local SQLite files and local uploaded images reset on redeploy or spin-down.
- **Connecting PostgreSQL (`DATABASE_URL`)**:
  1. Copy your PostgreSQL connection string (e.g., `postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require`).
  2. Set `DATABASE_URL` to that URL in **Render → Environment** (or in `backend/.env` locally).
  3. On startup, FastAPI automatically creates all tables (`users`, `complaints`, `complaint_history`, `admin_otp_codes`).
  4. Verify connectivity at `GET /api/health` (returns `"database": "postgresql", "database_connected": true`).
- **Uploaded Evidence Photos**: Attach a Render Persistent Disk mounted at `/var/data` (`UPLOAD_DIR=/var/data/uploads`) or use external object storage for production media persistence.

---

## 2. Backend Deployment on Render

The repository includes a [`render.yaml`](../render.yaml) blueprint at the project root.

1. Push the repository to GitHub (ensure `.env`, `backend/.env`, `backend/*.db`, and `backend/app/uploads/*` are ignored via `.gitignore`).
2. In Render, choose **New + → Web Service** (or **Blueprint** using `render.yaml`):
   - **Root Directory**: `backend`
   - **Runtime**: Python 3
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/api/health`
3. Configure Environment Variables in the Render dashboard:
   - `SECRET_KEY`: Generate a strong random secret (32+ bytes).
   - `ALGORITHM`: `HS256`
   - `ACCESS_TOKEN_EXPIRE_MINUTES`: `480`
   - `DATABASE_URL`: Your PostgreSQL connection URL (Neon / Supabase / Render PostgreSQL).
   - `UPLOAD_DIR`: `app/uploads` (or `/var/data/uploads` with a Persistent Disk)
   - `MAX_UPLOAD_SIZE_MB`: `5`
   - `CORS_ORIGINS`: Your Vercel / frontend URL (e.g., `https://your-app.vercel.app`)
   - `ADMIN_ALLOWED_EMAILS`: *(Optional)* Comma-separated officer emails or `@domain.com` suffixes permitted for Admin Portal OTP setup.
   - `OTP_DEMO_FALLBACK`: `true` (displays prototype OTP in the UI when SMTP is not configured; set `false` once SMTP is configured).
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `SMTP_USE_TLS`: *(Optional)* Configure for live email OTP delivery.

---

## 3. Admin Portal Onboarding & Password Reset

No server-side CLI setup is required:

1. Open `/login` and switch to **First-Time OTP Setup** inside the **Admin Portal** card.
2. Enter the officer's name and email, request the 6-digit OTP, enter the OTP, and set a password.
3. On subsequent visits, sign in directly with email and password.
4. If an officer forgets their password, click **Forgot password?** under Admin Sign In to receive a 6-digit reset OTP and set a new password.

---

## 4. Frontend Deployment on Vercel

The repository includes [`vercel.json`](../vercel.json) with SPA fallback rewrites so all React Router routes (`/citizen`, `/report`, `/admin`, `/login`, `/complaints/:id`) resolve cleanly on refresh.

1. In Vercel, import the GitHub repository (leave **Root Directory** as `.`).
2. Build settings:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Set Environment Variable in Vercel:
   - `VITE_API_BASE_URL`: Your deployed Render backend URL (e.g., `https://manacity-ai-3.onrender.com`) — **no trailing slash**.
4. Deploy and copy your assigned frontend URL into the Render backend's `CORS_ORIGINS` environment variable.
