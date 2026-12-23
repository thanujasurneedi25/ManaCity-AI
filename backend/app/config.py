from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    SECRET_KEY: str = "change-me-in-env-before-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480
    DATABASE_URL: str = f"sqlite:///{(BASE_DIR / 'manacity.db').as_posix()}"
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,http://[::1]:5173"
    UPLOAD_DIR: str = str(BASE_DIR / "app" / "uploads")
    MAX_UPLOAD_SIZE_MB: int = 5

    # Admin Email OTP Configuration
    ADMIN_ALLOWED_EMAILS: str = ""
    OTP_EXPIRE_MINUTES: int = 10
    OTP_DEMO_FALLBACK: bool = True

    # Optional SMTP Configuration for Real Email OTP Delivery
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = ""
    SMTP_USE_TLS: bool = True

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def database_url_resolved(self) -> str:
        url = self.DATABASE_URL.strip()
        if url.startswith("DATABASE_URL="):
            url = url.removeprefix("DATABASE_URL=").strip()
        if len(url) >= 2 and url[0] == url[-1] and url[0] in ("'", '"'):
            url = url[1:-1].strip()
        if not url:
            return f"sqlite:///{(BASE_DIR / 'manacity.db').as_posix()}"
        if url.startswith("sqlite:///./"):
            rel_path = url.removeprefix("sqlite:///./")
            return f"sqlite:///{(BASE_DIR / rel_path).as_posix()}"
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url.removeprefix("postgres://")
        if url.startswith("postgresql://"):
            return "postgresql+psycopg://" + url.removeprefix("postgresql://")
        return url

    @property
    def is_sqlite(self) -> bool:
        return self.database_url_resolved.startswith("sqlite")

    @property
    def database_backend(self) -> str:
        if self.is_sqlite:
            return "sqlite"
        if "postgresql" in self.database_url_resolved:
            return "postgresql"
        return "other"

    @property
    def smtp_configured(self) -> bool:
        return bool(
            self.SMTP_HOST.strip()
            and (self.SMTP_FROM_EMAIL.strip() or self.SMTP_USER.strip())
        )

    @property
    def allowed_admin_patterns(self) -> list[str]:
        return [
            pattern.strip().lower()
            for pattern in self.ADMIN_ALLOWED_EMAILS.split(",")
            if pattern.strip()
        ]

    @property
    def max_upload_bytes(self) -> int:
        return self.MAX_UPLOAD_SIZE_MB * 1024 * 1024

    @property
    def upload_path(self) -> Path:
        path = Path(self.UPLOAD_DIR)
        if not path.is_absolute():
            path = BASE_DIR / path
        path.mkdir(parents=True, exist_ok=True)
        return path


settings = Settings()
