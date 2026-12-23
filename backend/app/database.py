from sqlalchemy import Engine, create_engine, event, inspect, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import settings

is_sqlite = settings.is_sqlite

engine_kwargs: dict = {
    "future": True,
}

if is_sqlite:
    engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    # Keep managed cloud PostgreSQL connections healthy across idle periods.
    engine_kwargs["pool_pre_ping"] = True
    engine_kwargs["pool_recycle"] = 300

engine = create_engine(settings.database_url_resolved, **engine_kwargs)

if is_sqlite:

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def _ai_migration_columns(dialect_name: str) -> tuple[tuple[str, str], ...]:
    is_pg = dialect_name.startswith("postgresql")
    bool_false = "BOOLEAN NOT NULL DEFAULT FALSE" if is_pg else "BOOLEAN NOT NULL DEFAULT 0"
    dt_type = "TIMESTAMP WITH TIME ZONE" if is_pg else "DATETIME"
    return (
        ("ai_predicted_category", "VARCHAR(80)"),
        ("ai_confidence", "DOUBLE PRECISION" if is_pg else "FLOAT"),
        ("ai_classification_reason", "TEXT"),
        ("ai_suggested_priority", "VARCHAR(20)"),
        ("ai_priority_reason", "TEXT"),
        ("is_potential_duplicate", bool_false),
        ("duplicate_status", "VARCHAR(30) NOT NULL DEFAULT 'None'"),
        ("similar_complaints_json", "TEXT"),
        ("ai_processed_at", dt_type),
        ("admin_category_override", bool_false),
        ("admin_priority_override", bool_false),
        ("admin_duplicate_notes", "TEXT"),
        ("is_demo_data", bool_false),
    )


def ensure_ai_schema_columns(target_engine: Engine = engine) -> None:
    """Safely add Phase 3 AI columns to existing SQLite or PostgreSQL tables without dropping data."""
    inspector = inspect(target_engine)
    if not inspector.has_table("complaints"):
        return

    existing_cols = {col["name"] for col in inspector.get_columns("complaints")}
    if not existing_cols:
        return

    dialect_name = target_engine.dialect.name
    with target_engine.begin() as conn:
        for col_name, col_def in _ai_migration_columns(dialect_name):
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
