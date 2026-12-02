from datetime import datetime, timezone
import json
from pathlib import Path
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.ai_engine import ComplaintCandidate, ai_service
from app.config import settings
from app.database import get_db
from app.dependencies import get_current_user, require_citizen
from app.models import Complaint, ComplaintHistory, User
from app.schemas import (
    ISSUE_CATEGORIES,
    ComplaintHistoryResponse,
    ComplaintResponse,
    SimilarComplaintItem,
)

router = APIRouter(prefix="/api/complaints", tags=["Citizen Complaints"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}


def _parse_similar_complaints(raw_json: str | None) -> list[SimilarComplaintItem]:
    if not raw_json:
        return []
    try:
        parsed = json.loads(raw_json)
        if isinstance(parsed, list):
            return [SimilarComplaintItem(**item) for item in parsed]
    except (ValueError, TypeError):
        pass
    return []


def serialize_complaint(complaint: Complaint) -> ComplaintResponse:
    return ComplaintResponse(
        id=complaint.id,
        complaint_id=complaint.complaint_id,
        user_id=complaint.user_id,
        citizen_name=complaint.user.full_name if complaint.user else "Resident",
        citizen_email=complaint.user.email if complaint.user else "",
        title=complaint.title,
        description=complaint.description,
        category=complaint.category,
        locality=complaint.locality,
        landmark=complaint.landmark,
        image_path=complaint.image_path,
        priority=complaint.priority,
        status=complaint.status,
        ai_predicted_category=complaint.ai_predicted_category,
        ai_confidence=complaint.ai_confidence,
        ai_classification_reason=complaint.ai_classification_reason,
        ai_suggested_priority=complaint.ai_suggested_priority,
        ai_priority_reason=complaint.ai_priority_reason,
        is_potential_duplicate=bool(complaint.is_potential_duplicate),
        duplicate_status=complaint.duplicate_status or "None",
        similar_complaints=_parse_similar_complaints(complaint.similar_complaints_json),
        ai_processed_at=complaint.ai_processed_at,
        admin_category_override=bool(complaint.admin_category_override),
        admin_priority_override=bool(complaint.admin_priority_override),
        admin_duplicate_notes=complaint.admin_duplicate_notes,
        is_demo_data=bool(complaint.is_demo_data),
        created_at=complaint.created_at,
        updated_at=complaint.updated_at,
        history=[
            ComplaintHistoryResponse.model_validate(item)
            for item in complaint.history
        ],
    )


def _detect_image_extension(data: bytes) -> str | None:
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    return None


async def save_uploaded_image(upload: UploadFile) -> str:
    original_name = Path(upload.filename or "").name
    ext = Path(original_name).suffix.lower()

    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image extension. Allowed types: JPG, JPEG, PNG, WEBP.",
        )

    if upload.content_type and upload.content_type.lower() not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image content type.",
        )

    content = await upload.read(settings.max_upload_bytes + 1)
    if len(content) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
        )

    detected_ext = _detect_image_extension(content)
    if detected_ext is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is not a valid JPEG, PNG, or WEBP image.",
        )

    safe_ext = ".jpg" if ext == ".jpeg" and detected_ext == ".jpg" else detected_ext
    filename = f"{uuid.uuid4().hex}{safe_ext}"
    destination = settings.upload_path / filename
    destination.write_bytes(content)
    return f"/uploads/{filename}"


def _generate_complaint_id(db: Session) -> str:
    year = datetime.now(timezone.utc).year
    prefix = f"MC-{year}-"
    existing_ids = db.scalars(
        select(Complaint.complaint_id).where(Complaint.complaint_id.like(f"{prefix}%"))
    ).all()
    max_seq = 1000
    for cid in existing_ids:
        tail = cid.removeprefix(prefix)
        if tail.isdigit():
            max_seq = max(max_seq, int(tail))
    return f"{prefix}{max_seq + 1}"


@router.post("", response_model=ComplaintResponse, status_code=status.HTTP_201_CREATED)
async def create_complaint(
    title: str = Form(...),
    description: str = Form(...),
    category: str = Form(...),
    locality: str = Form(...),
    landmark: str = Form(...),
    image: UploadFile | None = File(default=None),
    current_user: User = Depends(require_citizen),
    db: Session = Depends(get_db),
):
    clean_title = title.strip()
    clean_desc = description.strip()
    clean_locality = locality.strip()
    clean_landmark = landmark.strip()

    if len(clean_title) < 8 or len(clean_title) > 200:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Title must be between 8 and 200 characters.",
        )
    if len(clean_desc) < 20:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Description must be at least 20 characters.",
        )
    if category not in ISSUE_CATEGORIES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Category must be one of: {', '.join(ISSUE_CATEGORIES)}.",
        )
    if len(clean_locality) < 2 or len(clean_landmark) < 3:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Valid locality and landmark are required.",
        )

    image_path: str | None = None
    if image is not None and image.filename:
        image_path = await save_uploaded_image(image)

    # Fetch existing SQLite complaints for TF-IDF duplicate similarity analysis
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
        title=clean_title,
        description=clean_desc,
        locality=clean_locality,
        fallback_category=category,
        existing_complaints=candidates,
        has_image=bool(image_path),
    )

    resolved_category = ai_result.classification.resolved_category or category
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

    complaint_code = _generate_complaint_id(db)

    complaint = Complaint(
        complaint_id=complaint_code,
        user_id=current_user.id,
        title=clean_title,
        description=clean_desc,
        category=resolved_category,
        locality=clean_locality,
        landmark=clean_landmark,
        image_path=image_path,
        priority=ai_result.priority.priority,
        status="Pending",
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
        ai_processed_at=ai_result.processed_at,
    )
    db.add(complaint)
    db.flush()

    duplicate_remark = (
        f" Potential duplicate warning ({len(similar_payload)} match(es))."
        if similar_payload
        else ""
    )
    initial_history = ComplaintHistory(
        complaint_id=complaint.id,
        previous_status=None,
        new_status="Pending",
        remarks=(
            f"Complaint registered for {clean_locality} ({clean_landmark}). "
            f"AI triage assigned {ai_result.priority.priority} priority.{duplicate_remark}"
        ),
        updated_by=f"{current_user.full_name} (Citizen)",
    )
    db.add(initial_history)
    db.commit()

    loaded = db.scalar(
        select(Complaint)
        .options(selectinload(Complaint.user), selectinload(Complaint.history))
        .where(Complaint.id == complaint.id)
    )
    return serialize_complaint(loaded)


@router.get("/my", response_model=list[ComplaintResponse])
def list_my_complaints(
    current_user: User = Depends(require_citizen),
    db: Session = Depends(get_db),
):
    rows = db.scalars(
        select(Complaint)
        .options(selectinload(Complaint.user), selectinload(Complaint.history))
        .where(Complaint.user_id == current_user.id)
        .order_by(Complaint.created_at.desc())
    ).all()
    return [serialize_complaint(row) for row in rows]


@router.get("/{complaint_id}", response_model=ComplaintResponse)
def get_complaint_detail(
    complaint_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    complaint = db.scalar(
        select(Complaint)
        .options(selectinload(Complaint.user), selectinload(Complaint.history))
        .where(Complaint.complaint_id == complaint_id)
    )
    if complaint is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Complaint '{complaint_id}' not found.",
        )

    if current_user.role != "admin" and complaint.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to access another citizen's complaint.",
        )

    return serialize_complaint(complaint)
