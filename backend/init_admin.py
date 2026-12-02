"""Secure CLI script to initialize or update the ManaCity AI Administrator account."""

from getpass import getpass
import os

from sqlalchemy import select

from app.auth import hash_password
from app.config import settings
from app.database import Base, SessionLocal, engine
from app.models import User


def init_admin() -> None:
    Base.metadata.create_all(bind=engine)

    email = (os.getenv("ADMIN_INIT_EMAIL") or settings.ADMIN_INIT_EMAIL).strip().lower()
    full_name = (os.getenv("ADMIN_INIT_NAME") or settings.ADMIN_INIT_NAME).strip()
    password = os.getenv("ADMIN_INIT_PASSWORD") or settings.ADMIN_INIT_PASSWORD

    if not email:
        email = input("Administrator email: ").strip().lower()
    if not full_name:
        full_name = input("Administrator full name [Municipal Administrator]: ").strip() or "Municipal Administrator"
    if not password:
        password = getpass("Administrator password (min 8 chars): ")
        confirm = getpass("Confirm administrator password: ")
        if password != confirm:
            raise SystemExit("Error: Passwords do not match.")

    if len(password) < 8:
        raise SystemExit("Error: Administrator password must be at least 8 characters.")

    with SessionLocal() as db:
        existing = db.scalar(select(User).where(User.email == email))
        if existing:
            existing.full_name = full_name
            existing.hashed_password = hash_password(password)
            existing.role = "admin"
            db.commit()
            print(f"Updated administrator account: {email}")
        else:
            admin_user = User(
                full_name=full_name,
                email=email,
                hashed_password=hash_password(password),
                role="admin",
            )
            db.add(admin_user)
            db.commit()
            print(f"Created administrator account: {email}")


if __name__ == "__main__":
    init_admin()
