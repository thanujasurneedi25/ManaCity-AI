from sqlalchemy import Engine, create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import settings

connect_args = (
    {"check_same_thread": False}
    if settings.database_url_resolved.startswith("sqlite")
    else {}
)

engine = create_engine(
    settings.database_url_resolved,
    connect_args=connect_args,
    future=True,
)

if settings.database_url_resolved.startswith("sqlite"):

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


AI_MIGRATION_COLUMNS: tuple[tuple[str, str], ...] = (
    ("ai_predicted_category", "VARCHAR(80)"),
    ("ai_confidence", "FLOAT"),
    ("ai_classification_reason", "TEXT"),
    ("ai_suggested_priority", "VARCHAR(20)"),
    ("ai_priority_reason", "TEXT"),
    ("is_potential_duplicate", "BOOLEAN NOT NULL DEFAULT 0"),
    ("duplicate_status", "VARCHAR(30) NOT NULL DEFAULT 'None'"),
    ("similar_complaints_json", "TEXT"),
    ("ai_processed_at", "DATETIME"),
    ("admin_category_override", "BOOLEAN NOT NULL DEFAULT 0"),
    ("admin_priority_override", "BOOLEAN NOT NULL DEFAULT 0"),
    ("admin_duplicate_notes", "TEXT"),
    ("is_demo_data", "BOOLEAN NOT NULL DEFAULT 0"),
)


def ensure_ai_schema_columns(target_engine: Engine = engine) -> None:
    """Safely add Phase 3 AI columns to existing SQLite tables without dropping data."""
    if not str(target_engine.url).startswith("sqlite"):
        return

    with target_engine.begin() as conn:
        rows = conn.execute(text("PRAGMA table_info(complaints)")).fetchall()
        existing_cols = {row[1] for row in rows}
        if not existing_cols:
            return
        for col_name, col_def in AI_MIGRATION_COLUMNS:
            if col_name not in existing_cols:
                conn.execute(
                    text(f"ALTER TABLE complaints ADD COLUMN {col_name} {col_def}")
                )


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
