from pathlib import Path
import io
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.auth import hash_password
from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.models import User

@pytest.fixture()
def client(monkeypatch, tmp_path: Path):
    test_db_path = tmp_path / "test_manacity.db"
    test_upload_dir = tmp_path / "test_uploads"
    test_upload_dir.mkdir(parents=True, exist_ok=True)
    monkeypatch.setattr(settings, "UPLOAD_DIR", str(test_upload_dir))

    engine = create_engine(
        f"sqlite:///{test_db_path.as_posix()}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    # Seed one administrator account securely in test DB (not via public registration)
    with TestingSessionLocal() as db:
        admin = User(
            full_name="Test Municipal Admin",
            email="admin-test@manacity.ai",
            hashed_password=hash_password("StrongAdminPass!99"),
            role="admin",
        )
        db.add(admin)
        db.commit()

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    engine.dispose()


def _minimal_png_bytes() -> bytes:
    # Valid PNG header + minimal IHDR + IEND chunk
    return (
        b"\x89PNG\r\n\x1a\n"
        b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
        b"\x00\x00\x00\x0cIDATx\x9cc\xf8\xcf\xc0\x00\x00\x03\x01\x01\x00\xc9\xfe\x92\xef"
        b"\x00\x00\x00\x00IEND\xaeB`\x82"
    )


def test_all_ten_workflows(client: TestClient):
    # 1. Citizen registration (including password confirmation validation)
    mismatch = client.post(
        "/api/auth/register",
        json={
            "full_name": "Citizen One",
            "email": "citizen1@example.com",
            "password": "Password123!",
            "confirm_password": "DifferentPassword!",
            "locality": "Madhapur",
        },
    )
    assert mismatch.status_code == 422

    reg1 = client.post(
        "/api/auth/register",
        json={
            "full_name": "Citizen One",
            "email": "citizen1@example.com",
            "password": "Password123!",
            "confirm_password": "Password123!",
            "locality": "Madhapur",
        },
    )
    assert reg1.status_code == 201
    assert reg1.json()["user"]["role"] == "citizen"

    # Register a second citizen for cross-citizen access checks
    reg2 = client.post(
        "/api/auth/register",
        json={
            "full_name": "Citizen Two",
            "email": "citizen2@example.com",
            "password": "Password123!",
            "confirm_password": "Password123!",
            "locality": "Kondapur",
        },
    )
    assert reg2.status_code == 201
    citizen2_token = reg2.json()["access_token"]

    # 2. Citizen login
    login_c1 = client.post(
        "/api/auth/login",
        json={
            "email": "citizen1@example.com",
            "password": "Password123!",
            "portal": "citizen",
        },
    )
    assert login_c1.status_code == 200
    citizen1_token = login_c1.json()["access_token"]

    me_resp = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {citizen1_token}"},
    )
    assert me_resp.status_code == 200
    assert me_resp.json()["email"] == "citizen1@example.com"

    # 3. Admin login (and ensure citizen cannot log into admin portal)
    citizen_as_admin = client.post(
        "/api/auth/login",
        json={
            "email": "citizen1@example.com",
            "password": "Password123!",
            "portal": "admin",
        },
    )
    assert citizen_as_admin.status_code == 403

    login_admin = client.post(
        "/api/auth/login",
        json={
            "email": "admin-test@manacity.ai",
            "password": "StrongAdminPass!99",
            "portal": "admin",
        },
    )
    assert login_admin.status_code == 200
    admin_token = login_admin.json()["access_token"]

    # 4 & 5. Citizen complaint submission + Image upload (and reject arbitrary non-image upload)
    bad_upload = client.post(
        "/api/complaints",
        headers={"Authorization": f"Bearer {citizen1_token}"},
        data={
            "title": "Deep pothole near metro station",
            "description": "Large pothole causing severe traffic slowdown and danger to riders.",
            "category": "Road Damage",
            "locality": "Madhapur",
            "landmark": "Near Metro Gate 2",
        },
        files={"image": ("evil.exe", io.BytesIO(b"MZ_not_an_image"), "application/octet-stream")},
    )
    assert bad_upload.status_code == 400

    create_resp = client.post(
        "/api/complaints",
        headers={"Authorization": f"Bearer {citizen1_token}"},
        data={
            "title": "Deep pothole near metro station",
            "description": "Large pothole causing severe traffic slowdown and danger to riders.",
            "category": "Road Damage",
            "locality": "Madhapur",
            "landmark": "Near Metro Gate 2",
        },
        files={"image": ("pothole.png", io.BytesIO(_minimal_png_bytes()), "image/png")},
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    assert created["status"] == "Pending"
    assert created["complaint_id"].startswith("MC-")
    assert created["image_path"].startswith("/uploads/")
    assert len(created["history"]) == 1
    complaint_id = created["complaint_id"]

    # 6. Citizen complaint tracking (my complaints & single complaint detail)
    my_list = client.get(
        "/api/complaints/my",
        headers={"Authorization": f"Bearer {citizen1_token}"},
    )
    assert my_list.status_code == 200
    assert len(my_list.json()) == 1
    assert my_list.json()[0]["complaint_id"] == complaint_id

    detail_own = client.get(
        f"/api/complaints/{complaint_id}",
        headers={"Authorization": f"Bearer {citizen1_token}"},
    )
    assert detail_own.status_code == 200

    # 9. Citizen attempting to access admin endpoints (must be rejected with 403)
    for method, url in [
        ("GET", "/api/admin/complaints"),
        ("GET", "/api/admin/dashboard/stats"),
        ("GET", "/api/admin/analytics"),
    ]:
        forbidden = client.request(
            method, url, headers={"Authorization": f"Bearer {citizen1_token}"}
        )
        assert forbidden.status_code == 403

    forbidden_patch = client.patch(
        f"/api/admin/complaints/{complaint_id}/status",
        headers={"Authorization": f"Bearer {citizen1_token}"},
        json={"status": "Resolved", "remarks": "Attempted escalation"},
    )
    assert forbidden_patch.status_code == 403

    # 10. Citizen attempting to access another citizen's complaint (must be rejected with 403)
    other_citizen_read = client.get(
        f"/api/complaints/{complaint_id}",
        headers={"Authorization": f"Bearer {citizen2_token}"},
    )
    assert other_citizen_read.status_code == 403

    # 7. Admin viewing all complaints, stats, analytics, and filters
    admin_list = client.get(
        "/api/admin/complaints?category=Road%20Damage&status=Pending",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert admin_list.status_code == 200
    assert len(admin_list.json()) == 1

    stats = client.get(
        "/api/admin/dashboard/stats",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert stats.status_code == 200
    assert stats.json()["total_complaints"] == 1
    assert stats.json()["pending_complaints"] == 1

    analytics = client.get(
        "/api/admin/analytics",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert analytics.status_code == 200
    assert len(analytics.json()["category_distribution"]) == 5

    # 8. Admin updating complaint status with remarks
    updated_resp = client.patch(
        f"/api/admin/complaints/{complaint_id}/status",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "status": "In Progress",
            "priority": "High",
            "remarks": "Asphalt repair crew dispatched to Madhapur.",
        },
    )
    assert updated_resp.status_code == 200
    updated = updated_resp.json()
    assert updated["status"] == "In Progress"
    assert updated["priority"] == "High"
    assert len(updated["history"]) == 2
    assert updated["history"][1]["previous_status"] == "Pending"
    assert updated["history"][1]["new_status"] == "In Progress"
    assert "dispatched" in updated["history"][1]["remarks"]
