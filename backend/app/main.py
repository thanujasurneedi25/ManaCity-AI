from contextlib import asynccontextmanager
import logging

from fastapi import Depends, FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.config import settings
from app.database import Base, engine, ensure_ai_schema_columns, get_db
from app.routes import admin, ai, authentication, complaints

logger = logging.getLogger("manacity.api")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if settings.SECRET_KEY == "change-me-in-env-before-production":
        logger.warning(
            "Using default SECRET_KEY placeholder. Set a strong SECRET_KEY in backend/.env."
        )
    Base.metadata.create_all(bind=engine)
    ensure_ai_schema_columns(engine)
    settings.upload_path.mkdir(parents=True, exist_ok=True)
    yield


app = FastAPI(
    title="ManaCity AI – Smart Civic Issue Reporting & Management API",
    version="3.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(_request: Request, exc: SQLAlchemyError):
    logger.exception("Database error encountered: %s", exc)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "A database error occurred while processing your request."},
    )


app.mount("/uploads", StaticFiles(directory=str(settings.upload_path)), name="uploads")

app.include_router(authentication.router)
app.include_router(complaints.router)
app.include_router(admin.router)
app.include_router(ai.router)


@app.get("/api/health", tags=["Health"])
def health_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {
        "status": "ok",
        "service": "manacity-ai-backend",
        "database": settings.database_backend,
        "database_connected": True,
    }
