# ManaCity AI – Deployment Guide (Vercel + Render)

This guide explains how to deploy the **React + Vite** frontend to **Vercel** and the **Python + FastAPI** backend to **Render** without committing secrets or losing storage awareness.

---

## 1. Important Storage Persistence Notice

ManaCity AI uses **SQLite** (`backend/manacity.db`) and **local filesystem uploads** (`backend/app/uploads/`) by default for local development and hackathon evaluation.

- On **ephemeral hosting disks** (such as Render's free tier without a Persistent Disk), local SQLite files and uploaded images are **wiped whenever the container restarts, redeploys, or spins down**.
- **Recommended options for persistent cloud deployments:**
  1. **Render Persistent Disk**: Mount a persistent disk (e.g., `/var/data`) on the Render web service and set:
     - `DATABASE_URL=sqlite:////var/data/manacity.db`
     - `UPLOAD_DIR=/var/data/uploads`
  2. **Production Upgrade Path**: Switch `DATABASE_URL` to a managed PostgreSQL instance and store uploaded evidence images in S3-compatible object storage (AWS S3 / Cloudflare R2).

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
   - `DATABASE_URL`: `sqlite:///./manacity.db` (or `sqlite:////var/data/manacity.db` with a Persistent Disk)
   - `UPLOAD_DIR`: `app/uploads` (or `/var/data/uploads` with a Persistent Disk)
   - `MAX_UPLOAD_SIZE_MB`: `5`
   - `CORS_ORIGINS`: Your Vercel frontend URL (e.g., `https://your-app.vercel.app`)
4. Initialize the Administrator account using the Render Shell after the first deploy:
   ```bash
   python init_admin.py
   ```
   *(Optional for demo evaluation: `python seed_demo.py`)*

---

## 3. Frontend Deployment on Vercel

The repository includes [`vercel.json`](../vercel.json) with SPA fallback rewrites so all React Router routes (`/citizen`, `/report`, `/admin`, `/login`, `/complaints/:id`) resolve cleanly on refresh.

1. In Vercel, import the GitHub repository (leave **Root Directory** as `.`).
2. Build settings:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Set Environment Variable in Vercel:
   - `VITE_API_BASE_URL`: Your deployed Render backend URL (e.g., `https://your-backend.onrender.com`) — **no trailing slash**.
4. Deploy and copy your assigned `https://*.vercel.app` URL back into the Render backend's `CORS_ORIGINS` environment variable.
