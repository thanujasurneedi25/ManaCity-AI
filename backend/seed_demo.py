"""
Safe demonstration database seed script for ManaCity AI.

Usage:
  python seed_demo.py          # Seed realistic demo complaints (idempotent)
  python seed_demo.py --clear  # Remove ONLY demonstration records (is_demo_data=True)
"""

import argparse
from datetime import datetime, timedelta, timezone
import json
import os
import secrets

from sqlalchemy import delete, select

from app.ai_engine import ComplaintCandidate, ai_service
from app.auth import hash_password
from app.database import Base, SessionLocal, engine, ensure_ai_schema_columns
from app.models import Complaint, ComplaintHistory, User

DEMO_CITIZEN_EMAIL = "demo.citizen@manacity.ai"
DEMO_CITIZEN_NAME = "Demo Citizen (Showcase)"

DEMO_COMPLAINTS = [
    {
        "complaint_id": "MC-2026-D001",
        "title": "Large pothole near Cyber Towers main bus stop",
        "description": (
            "There is a large pothole on the main road near the Cyber Towers bus stop "
            "causing traffic slowdowns and accident risk for two-wheelers."
        ),
        "category": "Road Damage",
        "locality": "Madhapur",
        "landmark": "Cyber Towers Bus Stop Gate 2",
        "status": "In Progress",
        "hours_ago": 42,
        "history_notes": [
            ("Pending", "Under Review", "Verified arterial damage near transit stop."),
            ("Under Review", "In Progress", "Road resurfacing crew dispatched for cold-mix repair."),
        ],
    },
    {
        "complaint_id": "MC-2026-D002",
        "title": "Garbage bins overflowing for three days near KPHB Market",
        "description": (
            "Three municipal garbage bins are overflowing onto the footpath, creating foul "
            "smell and unsanitary waste pileup outside the market lane."
        ),
        "category": "Garbage Management",
        "locality": "Kukatpally",
        "landmark": "KPHB Market Road Pillar A712",
        "status": "Resolved",
        "hours_ago": 72,
        "history_notes": [
            ("Pending", "Under Review", "Sanitation route supervisor notified."),
            ("Under Review", "In Progress", "Compactor truck dispatched for morning clearance."),
            ("In Progress", "Resolved", "All three bins emptied and perimeter disinfected."),
        ],
    },
    {
        "complaint_id": "MC-2026-D003",
        "title": "Open manhole and blocked storm drain causing waterlogging",
        "description": (
            "Open manhole cover missing beside a clogged stormwater drain on the busy junction, "
            "creating immediate danger and ankle-deep stagnant water."
        ),
        "category": "Drainage Problems",
        "locality": "Begumpet",
        "landmark": "Shoppers Stop Bus Bay Junction",
        "status": "Under Review",
        "hours_ago": 18,
        "history_notes": [
            ("Pending", "Under Review", "Flagged as urgent drainage safety hazard; desilting unit alerted."),
        ],
    },
    {
        "complaint_id": "MC-2026-D004",
        "title": "Streetlight poles dark near Botanical Garden pedestrian crossing",
        "description": (
            "Four consecutive LED streetlight poles have been non-functional at night near "
            "the public walkway and hospital approach road, creating darkness."
        ),
        "category": "Streetlight Issues",
        "locality": "Kondapur",
        "landmark": "Opposite Botanical Garden Main Gate",
        "status": "Pending",
        "hours_ago": 9,
        "history_notes": [],
    },
    {
        "complaint_id": "MC-2026-D005",
        "title": "Severe drinking water pipeline leakage flooding Road 12",
        "description": (
            "Severe water leakage from a burst underground supply pipeline is wasting potable "
            "water and reducing pressure across residential apartments."
        ),
        "category": "Water Supply",
        "locality": "Banjara Hills",
        "landmark": "Road No. 12 near Virinchi Hospital",
        "status": "In Progress",
        "hours_ago": 12,
        "history_notes": [
            ("Pending", "Under Review", "Escalated to Municipal Waterworks Board."),
            ("Under Review", "In Progress", "Emergency valve isolation crew on site."),
        ],
    },
    {
        "complaint_id": "MC-2026-D006",
        "title": "Big pothole beside Cyber Towers bus stand",
        "description": (
            "There is a big pothole beside the Cyber Towers bus stand on the main road "
            "slowing down evening commuters."
        ),
        "category": "Road Damage",
        "locality": "Madhapur",
        "landmark": "Beside Cyber Towers Bus Stand",
        "status": "Pending",
        "hours_ago": 4,
        "history_notes": [],
    },
    {
        "complaint_id": "MC-2026-D007",
        "title": "Minor faded lane markings near community park entrance",
        "description": (
            "Minor faded road lane paint near the quiet residential park entrance; "
            "pedestrian crosswalk lines could use repainting."
        ),
        "category": "Road Damage",
        "locality": "Jubilee Hills",
        "landmark": "Park Gate 3 Crossroad",
        "status": "Pending",
        "hours_ago": 24,
        "history_notes": [],
    },
    {
        "complaint_id": "MC-2026-D008",
        "title": "Flickering streetlight poles fixed along IT corridor walkway",
        "description": (
            "Three LED streetlight poles near the Mindspace underpass were flickering "
            "and causing poor visibility for evening pedestrians."
        ),
        "category": "Streetlight Issues",
        "locality": "Gachibowli",
        "landmark": "Mindspace Underpass North Exit",
        "status": "Resolved",
        "hours_ago": 96,
        "history_notes": [
            ("Pending", "Under Review", "Assigned to Urban Electrical & Lighting Grid."),
            ("Under Review", "In Progress", "Line crew replaced faulty driver units on all 3 poles."),
            ("In Progress", "Resolved", "Night illumination verified at 100% output."),
        ],
    },
    {
        "complaint_id": "MC-2026-D009",
        "title": "Clogged storm drain cleared near Secunderabad Clock Tower",
        "description": (
            "Accumulated silt and plastic debris blocked the roadside stormwater grate, "
            "causing rainwater stagnation at the bus bay."
        ),
        "category": "Drainage Problems",
        "locality": "Secunderabad",
        "landmark": "Clock Tower Bus Bay East",
        "status": "Resolved",
        "hours_ago": 120,
        "history_notes": [
            ("Pending", "Under Review", "Stormwater & Sewerage Cell scheduled jetting unit."),
            ("Under Review", "In Progress", "Desilting and grate clearance completed."),
            ("In Progress", "Resolved", "Drain flow restored and debris hauled away."),
        ],
    },
    {
        "complaint_id": "MC-2026-D010",
        "title": "Leaking municipal water valve repaired in Ameerpet",
        "description": (
            "Continuous water seepage from a damaged street-level distribution valve "
            "near the metro station exit was flooding the service lane."
        ),
        "category": "Water Supply",
        "locality": "Ameerpet",
        "landmark": "Metro Station Gate B Service Road",
        "status": "Resolved",
        "hours_ago": 84,
        "history_notes": [
            ("Pending", "Under Review", "Waterworks Board inspected valve chamber."),
            ("Under Review", "In Progress", "Replaced worn gasket and sealed main joint."),
            ("In Progress", "Resolved", "Pressure test passed with zero leakage."),
        ],
    },
]


def clear_demo_records() -> None:
    Base.metadata.create_all(bind=engine)
    ensure_ai_schema_columns(engine)
    with SessionLocal() as db:
        deleted = db.execute(
            delete(Complaint).where(Complaint.is_demo_data.is_(True))
        ).rowcount
        db.commit()
        print(f"Removed {deleted or 0} demonstration complaint record(s).")


def seed_demo_records() -> None:
    Base.metadata.create_all(bind=engine)
    ensure_ai_schema_columns(engine)

    with SessionLocal() as db:
        demo_user = db.scalar(select(User).where(User.email == DEMO_CITIZEN_EMAIL))
        if demo_user is None:
            raw_pw = os.getenv("DEMO_CITIZEN_PASSWORD") or secrets.token_urlsafe(16)
            demo_user = User(
                full_name=DEMO_CITIZEN_NAME,
                email=DEMO_CITIZEN_EMAIL,
                hashed_password=hash_password(raw_pw),
                role="citizen",
                locality="Madhapur",
            )
            db.add(demo_user)
            db.flush()

        created_count = 0
        now = datetime.now(timezone.utc)

        for spec in DEMO_COMPLAINTS:
            exists = db.scalar(
                select(Complaint).where(Complaint.complaint_id == spec["complaint_id"])
            )
            if exists is not None:
                continue

            existing_rows = db.scalars(select(Complaint)).all()
            candidates = [
                ComplaintCandidate(
                    complaint_id=row.complaint_id,
                    title=row.title,
                    description=row.description,
                    category=row.category,
                    locality=row.locality,
                    landmark=row.landmark,
                    status=row.status,
                )
                for row in existing_rows
            ]

            ai_result = ai_service.analyze_complaint(
                title=spec["title"],
                description=spec["description"],
                locality=spec["locality"],
                fallback_category=spec["category"],
                existing_complaints=candidates,
                has_image=False,
            )

            similar_payload = [
                {
                    "complaint_id": m.complaint_id,
                    "title": m.title,
                    "locality": m.locality,
                    "category": m.category,
                    "status": m.status,
                    "similarity_score": m.similarity_score,
                    "similarity_percent": m.similarity_percent,
                    "same_locality": m.same_locality,
                }
                for m in ai_result.duplicates.matches
            ]

            created_ts = now - timedelta(hours=spec["hours_ago"])
            complaint = Complaint(
                complaint_id=spec["complaint_id"],
                user_id=demo_user.id,
                title=spec["title"],
                description=spec["description"],
                category=ai_result.classification.resolved_category or spec["category"],
                locality=spec["locality"],
                landmark=spec["landmark"],
                image_path=None,
                priority=ai_result.priority.priority,
                status=spec["status"],
                ai_predicted_category=ai_result.classification.predicted_category,
                ai_confidence=ai_result.classification.confidence,
                ai_classification_reason=ai_result.classification.reason,
                ai_suggested_priority=ai_result.priority.priority,
                ai_priority_reason=ai_result.priority.reason,
                is_potential_duplicate=ai_result.duplicates.is_potential_duplicate,
                duplicate_status=(
                    "Flagged" if ai_result.duplicates.is_potential_duplicate else "None"
                ),
                similar_complaints_json=json.dumps(similar_payload),
                ai_processed_at=created_ts,
                is_demo_data=True,
                created_at=created_ts,
                updated_at=created_ts,
            )
            db.add(complaint)
            db.flush()

            db.add(
                ComplaintHistory(
                    complaint_id=complaint.id,
                    previous_status=None,
                    new_status="Pending",
                    remarks=f"[DEMO RECORD] Registered for {spec['locality']} ({spec['landmark']}).",
                    updated_by=f"{DEMO_CITIZEN_NAME}",
                    updated_at=created_ts,
                )
            )

            for step_idx, (prev_st, new_st, note) in enumerate(spec["history_notes"], start=1):
                step_ts = created_ts + timedelta(hours=step_idx * 2)
                db.add(
                    ComplaintHistory(
                        complaint_id=complaint.id,
                        previous_status=prev_st,
                        new_status=new_st,
                        remarks=f"[DEMO RECORD] {note}",
                        updated_by="Demo Municipal Ops",
                        updated_at=step_ts,
                    )
                )
                complaint.updated_at = step_ts

            created_count += 1

        db.commit()
        print(f"Seeded {created_count} demonstration complaint record(s) (is_demo_data=True).")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed or clear ManaCity AI demo data.")
    parser.add_argument(
        "--clear",
        action="store_true",
        help="Delete only demonstration complaint records (is_demo_data=True).",
    )
    args = parser.parse_args()
    if args.clear:
        clear_demo_records()
    else:
        seed_demo_records()
