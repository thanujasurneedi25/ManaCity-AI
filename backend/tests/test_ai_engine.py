import io
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.ai_engine import ComplaintCandidate, ai_service
from app.ai_engine.classifier import classify_complaint
from app.ai_engine.duplicate_detector import detect_duplicates
from app.ai_engine.priority_detector import detect_priority
from app.auth import hash_password
from app.config import settings
from app.database import Base, ensure_ai_schema_columns, get_db
from app.main import app
from app.models import User

TEST_DB_PATH = Path(__file__).resolve().parent / "test_ai_manacity.db"


@pytest.fixture()
def client():
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()

    engine = create_engine(
        f"sqlite:///{TEST_DB_PATH.as_posix()}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    ensure_ai_schema_columns(engine)

    with TestingSessionLocal() as db:
        db.add(
            User(
                full_name="AI Test Admin",
                email="ai-admin@manacity.ai",
                hashed_password=hash_password("AdminPass!123"),
                role="admin",
            )
        )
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
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()


# ---------------- A. Classification Tests ----------------
def test_classification_categories_and_ambiguity():
    road = classify_complaint(
        "Pothole hazard", "There is a large pothole on the main road."
    )
    assert road.predicted_category == "Road Damage"
    assert not road.is_uncertain

    garbage = classify_complaint(
        "Waste pileup", "Garbage bins have been overflowing for several days."
    )
    assert garbage.predicted_category == "Garbage Management"

    drainage = classify_complaint(
        "Blocked drain", "Stormwater drain grate is clogged causing waterlogging."
    )
    assert drainage.predicted_category == "Drainage Problems"

    streetlight = classify_complaint(
        "Dark street", "LED streetlight poles have been out causing darkness."
    )
    assert streetlight.predicted_category == "Streetlight Issues"

    water = classify_complaint(
        "Pipe leak", "Water is leaking continuously from the underground pipeline."
    )
    assert water.predicted_category == "Water Supply"

    ambiguous = classify_complaint(
        "General concern",
        "Please look into this matter near block C soon.",
        fallback_category="Road Damage",
    )
    assert ambiguous.predicted_category is None
    assert ambiguous.is_uncertain is True
    assert ambiguous.resolved_category == "Road Damage"

    empty = classify_complaint("", "", fallback_category="Water Supply")
    assert empty.predicted_category is None
    assert empty.resolved_category == "Water Supply"


# ---------------- B. Priority Detection Tests ----------------
def test_priority_detection_levels():
    low = detect_priority(
        "Minor lane paint",
        "Minor faded lane markings near the park gate.",
        category="Road Damage",
    )
    assert low.priority == "Low"

    medium = detect_priority(
        "Small garbage accumulation",
        "Small garbage accumulation beside the corner bin.",
        category="Garbage Management",
    )
    assert medium.priority == "Medium"

    high_road = detect_priority(
        "Major road damage",
        "Major road damage affecting traffic along the main road.",
        category="Road Damage",
    )
    assert high_road.priority == "High"

    high_light = detect_priority(
        "Streetlight outage",
        "Streetlight failure in an important public area near the hospital.",
        category="Streetlight Issues",
    )
    assert high_light.priority == "High"

    high_water = detect_priority(
        "Severe water leakage",
        "Severe water leakage from pipeline affecting public supply.",
        category="Water Supply",
    )
    assert high_water.priority == "High"

    critical = detect_priority(
        "Open manhole danger",
        "Open manhole cover missing on busy junction causing immediate hazard.",
        category="Drainage Problems",
    )
    assert critical.priority == "Critical"
    assert "human assessment" in critical.reason.lower()


# ---------------- C. TF-IDF Duplicate Detection Tests ----------------
def test_duplicate_detection_scenarios():
    existing = [
        ComplaintCandidate(
            complaint_id="MC-2026-1001",
            title="Large pothole near the main bus stop",
            description="There is a large pothole near the main bus stop blocking traffic.",
            category="Road Damage",
            locality="Madhapur",
            landmark="Main Bus Stop",
            status="Pending",
        ),
        ComplaintCandidate(
            complaint_id="MC-2026-1002",
            title="Broken speed bump near school",
            description="Concrete speed breaker eroded near high school entrance.",
            category="Road Damage",
            locality="Madhapur",
            landmark="High School Gate",
            status="Pending",
        ),
        ComplaintCandidate(
            complaint_id="MC-2026-1003",
            title="Overflowing bins at market",
            description="Garbage bins overflowing for 3 days.",
            category="Garbage Management",
            locality="Madhapur",
            landmark="Market Lane",
            status="Pending",
        ),
        ComplaintCandidate(
            complaint_id="MC-2026-1004",
            title="Large pothole near main bus stop",
            description="Old repaired pothole near main bus stop.",
            category="Road Damage",
            locality="Madhapur",
            landmark="Main Bus Stop",
            status="Resolved",
        ),
    ]

    # 1. Nearly identical
    near_exact = detect_duplicates(
        title="Large pothole near the main bus stop",
        description="Large pothole near the main bus stop blocking traffic.",
        category="Road Damage",
        locality="Madhapur",
        existing_complaints=existing,
    )
    assert near_exact.is_potential_duplicate is True
    assert near_exact.matches[0].complaint_id == "MC-2026-1001"
    assert near_exact.matches[0].similarity_percent >= 70

    # 2. Similar descriptions with different wording ("big" ~ "large", "beside" ~ "near", "bus stand" ~ "bus stop")
    reworded = detect_duplicates(
        title="Big pothole beside bus stand",
        description="There is a big pothole beside the bus stand.",
        category="Road Damage",
        locality="Madhapur",
        existing_complaints=existing,
    )
    assert reworded.is_potential_duplicate is True
    assert reworded.matches[0].complaint_id == "MC-2026-1001"

    # 3. Different complaints in the same locality (unrelated categories)
    different_cat = detect_duplicates(
        title="Flickering streetlight pole",
        description="LED lamp post flickering at night in Madhapur.",
        category="Streetlight Issues",
        locality="Madhapur",
        existing_complaints=existing,
    )
    assert different_cat.is_potential_duplicate is False

    # 4. Same category but unrelated issue
    unrelated_same_cat = detect_duplicates(
        title="Faded zebra crossing paint",
        description="Pedestrian crosswalk markings faded near IT park.",
        category="Road Damage",
        locality="Madhapur",
        existing_complaints=existing,
    )
    assert unrelated_same_cat.is_potential_duplicate is False

    # 5. Resolved complaints excluded by default, included when requested
    assert all(m.complaint_id != "MC-2026-1004" for m in near_exact.matches)
    with_resolved = detect_duplicates(
        title="Large pothole near main bus stop",
        description="Old pothole near main bus stop.",
        category="Road Damage",
        locality="Madhapur",
        existing_complaints=existing,
        include_resolved=True,
    )
    assert any(m.complaint_id == "MC-2026-1004" for m in with_resolved.matches)

    # 6. Empty input and empty candidate list safety
    empty_res = ai_service.analyze_complaint(
        title="",
        description="",
        locality="",
        fallback_category="Road Damage",
        existing_complaints=[],
    )
    assert empty_res.duplicates.is_potential_duplicate is False


# ---------------- D. End-to-End FastAPI + SQLite + AI Integration Tests ----------------
def test_ai_fastapi_sqlite_integration_and_overrides(client: TestClient):
    # Register citizen
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "AI Integration Citizen",
            "email": "ai-citizen@example.com",
            "password": "Password123!",
            "confirm_password": "Password123!",
            "locality": "Madhapur",
        },
    )
    assert reg.status_code == 201
    cit_token = reg.json()["access_token"]

    # Login admin
    adm_login = client.post(
        "/api/auth/login",
        json={
            "email": "ai-admin@manacity.ai",
            "password": "AdminPass!123",
            "portal": "admin",
        },
    )
    assert adm_login.status_code == 200
    adm_token = adm_login.json()["access_token"]

    # Analyze draft without saving
    preview = client.post(
        "/api/ai/analyze",
        headers={"Authorization": f"Bearer {cit_token}"},
        json={
            "title": "Water leaking continuously",
            "description": "Severe water leakage from the underground pipeline on main road.",
            "locality": "Madhapur",
            "category": "Road Damage",
        },
    )
    assert preview.status_code == 200
    assert preview.json()["predicted_category"] == "Water Supply"
    assert preview.json()["suggested_priority"] == "High"

    # Submit first complaint
    c1 = client.post(
        "/api/complaints",
        headers={"Authorization": f"Bearer {cit_token}"},
        data={
            "title": "Large pothole near main bus stop",
            "description": "There is a large pothole on the main road near the main bus stop.",
            "category": "Garbage Management",  # Intentional mismatch; AI should classify Road Damage
            "locality": "Madhapur",
            "landmark": "Main Bus Stop",
        },
    )
    assert c1.status_code == 201
    c1_data = c1.json()
    assert c1_data["ai_predicted_category"] == "Road Damage"
    assert c1_data["category"] == "Road Damage"
    assert c1_data["priority"] == "High"
    assert c1_data["is_potential_duplicate"] is False

    # Submit second similar complaint (reworded) -> triggers TF-IDF duplicate flag
    c2 = client.post(
        "/api/complaints",
        headers={"Authorization": f"Bearer {cit_token}"},
        data={
            "title": "Big pothole beside bus stand",
            "description": "There is a big pothole beside the bus stand on main road.",
            "category": "Road Damage",
            "locality": "Madhapur",
            "landmark": "Beside Bus Stand",
        },
    )
    assert c2.status_code == 201
    c2_data = c2.json()
    assert c2_data["is_potential_duplicate"] is True
    assert c2_data["duplicate_status"] == "Flagged"
    assert c2_data["similar_complaints"][0]["complaint_id"] == c1_data["complaint_id"]

    # Admin filters by AI category and potential_duplicates
    dup_list = client.get(
        "/api/admin/complaints?ai_category=Road%20Damage&potential_duplicates=true",
        headers={"Authorization": f"Bearer {adm_token}"},
    )
    assert dup_list.status_code == 200
    assert len(dup_list.json()) == 1
    assert dup_list.json()[0]["complaint_id"] == c2_data["complaint_id"]

    # Admin overrides category, priority, and confirms duplicate while preserving AI outputs
    override = client.patch(
        f"/api/admin/complaints/{c2_data['complaint_id']}/status",
        headers={"Authorization": f"Bearer {adm_token}"},
        json={
            "status": "Under Review",
            "category": "Drainage Problems",
            "priority": "Critical",
            "duplicate_status": "Confirmed Duplicate",
            "duplicate_notes": f"Confirmed same site as {c1_data['complaint_id']}.",
            "remarks": "Inspector reassigned to drainage culvert repair.",
        },
    )
    assert override.status_code == 200
    ov = override.json()
    assert ov["category"] == "Drainage Problems"
    assert ov["priority"] == "Critical"
    assert ov["admin_category_override"] is True
    assert ov["admin_priority_override"] is True
    assert ov["duplicate_status"] == "Confirmed Duplicate"
    # Preserved AI suggestions remain untouched
    assert ov["ai_predicted_category"] == "Road Damage"
    assert ov["ai_suggested_priority"] == "High"
