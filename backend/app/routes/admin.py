from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.ai_engine import ComplaintCandidate
from app.ai_engine.duplicate_detector import detect_duplicates
from app.database import get_db
from app.dependencies import require_admin
from app.models import Complaint, ComplaintHistory, User
from app.routes.complaints import serialize_complaint
from app.schemas import (
    COMPLAINT_STATUSES,
    ISSUE_CATEGORIES,
    PRIORITY_LEVELS,
    AdminAnalyticsResponse,
    AdminDashboardStats,
    AdminStatusUpdateRequest,
    CategoryAnalyticsItem,
    ComplaintResponse,
    DistributionItem,
    SimilarComplaintItem,
)

router = APIRouter(
    prefix="/api/admin",
    tags=["Administrator"],
    dependencies=[Depends(require_admin)],
)


@router.get("/complaints", response_model=list[ComplaintResponse])
def list_all_complaints(
    category: str | None = Query(default=None),
    ai_category: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    priority: str | None = Query(default=None),
    potential_duplicates: bool | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Complaint)
        .join(Complaint.user)
        .options(selectinload(Complaint.user), selectinload(Complaint.history))
    )

    if category and category != "All":
        stmt = stmt.where(Complaint.category == category)
    if ai_category and ai_category != "All":
        if ai_category == "Uncertain":
            stmt = stmt.where(Complaint.ai_predicted_category.is_(None))
        else:
            stmt = stmt.where(Complaint.ai_predicted_category == ai_category)
    if status_filter and status_filter != "All":
        stmt = stmt.where(Complaint.status == status_filter)
    if priority and priority != "All":
        stmt = stmt.where(Complaint.priority == priority)
    if potential_duplicates is True:
        stmt = stmt.where(Complaint.is_potential_duplicate.is_(True))
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Complaint.complaint_id.ilike(pattern),
                Complaint.title.ilike(pattern),
                Complaint.locality.ilike(pattern),
                Complaint.landmark.ilike(pattern),
                User.full_name.ilike(pattern),
            )
        )

    rows = db.scalars(stmt.order_by(Complaint.created_at.desc())).all()
    return [serialize_complaint(row) for row in rows]


@router.get("/dashboard/stats", response_model=AdminDashboardStats)
def get_dashboard_stats(db: Session = Depends(get_db)):
    rows = db.scalars(select(Complaint)).all()
    total = len(rows)
    pending = sum(1 for c in rows if c.status == "Pending")
    under_review = sum(1 for c in rows if c.status == "Under Review")
    in_progress = sum(1 for c in rows if c.status == "In Progress")
    resolved = sum(1 for c in rows if c.status == "Resolved")
    rejected = sum(1 for c in rows if c.status == "Rejected")
    high_priority = sum(1 for c in rows if c.priority in ("High", "Critical"))
    potential_duplicates = sum(1 for c in rows if c.is_potential_duplicate)

    return AdminDashboardStats(
        total_complaints=total,
        pending_complaints=pending,
        under_review_complaints=under_review,
        in_progress_complaints=in_progress,
        resolved_complaints=resolved,
        rejected_complaints=rejected,
        high_priority_complaints=high_priority,
        potential_duplicates_count=potential_duplicates,
    )


@router.patch("/complaints/{complaint_id}/status", response_model=ComplaintResponse)
def update_complaint_status(
    complaint_id: str,
    payload: AdminStatusUpdateRequest,
    current_admin: User = Depends(require_admin),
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

    previous_status = complaint.status
    override_notes: list[str] = []

    complaint.status = payload.status
    if payload.priority is not None and payload.priority != complaint.priority:
        override_notes.append(
            f"Priority overridden from {complaint.priority} to {payload.priority}"
        )
        complaint.priority = payload.priority
        complaint.admin_priority_override = True

    if payload.category is not None and payload.category != complaint.category:
        override_notes.append(
            f"Category corrected from {complaint.category} to {payload.category}"
        )
        complaint.category = payload.category
        complaint.admin_category_override = True

    if payload.duplicate_status is not None:
        complaint.duplicate_status = payload.duplicate_status
        if payload.duplicate_status == "Not Duplicate":
            complaint.is_potential_duplicate = False
        elif payload.duplicate_status in ("Flagged", "Confirmed Duplicate"):
            complaint.is_potential_duplicate = True
        override_notes.append(f"Duplicate review: {payload.duplicate_status}")

    if payload.duplicate_notes is not None:
        complaint.admin_duplicate_notes = payload.duplicate_notes.strip() or None

    base_remark = (payload.remarks or "").strip() or (
        f"Status updated from {previous_status} to {payload.status}."
    )
    if override_notes:
        full_remark = f"{base_remark} ({'; '.join(override_notes)})"
    else:
        full_remark = base_remark

    history_entry = ComplaintHistory(
        complaint_id=complaint.id,
        previous_status=previous_status,
        new_status=payload.status,
        remarks=full_remark,
        updated_by=f"{current_admin.full_name} (Admin)",
    )
    db.add(history_entry)
    db.commit()

    refreshed = db.scalar(
        select(Complaint)
        .options(selectinload(Complaint.user), selectinload(Complaint.history))
        .where(Complaint.id == complaint.id)
    )
    return serialize_complaint(refreshed)


@router.get(
    "/complaints/{complaint_id}/duplicates",
    response_model=list[SimilarComplaintItem],
)
def inspect_complaint_duplicates(
    complaint_id: str,
    include_resolved: bool = Query(default=True),
    db: Session = Depends(get_db),
):
    """Allow administrators to inspect potential duplicates including historical resolved complaints."""
    target = db.scalar(
        select(Complaint).where(Complaint.complaint_id == complaint_id)
    )
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Complaint '{complaint_id}' not found.",
        )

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

    result = detect_duplicates(
        title=target.title,
        description=target.description,
        category=target.category,
        locality=target.locality,
        existing_complaints=candidates,
        exclude_complaint_id=target.complaint_id,
        include_resolved=include_resolved,
    )
    return [
        SimilarComplaintItem(
            complaint_id=m.complaint_id,
            title=m.title,
            locality=m.locality,
            category=m.category,
            status=m.status,
            similarity_score=m.similarity_score,
            similarity_percent=m.similarity_percent,
            same_locality=m.same_locality,
        )
        for m in result.matches
    ]


@router.get("/analytics", response_model=AdminAnalyticsResponse)
def get_admin_analytics(db: Session = Depends(get_db)):
    rows = db.scalars(select(Complaint)).all()

    category_distribution = []
    for cat in ISSUE_CATEGORIES:
        cat_rows = [c for c in rows if c.category == cat]
        resolved_count = sum(1 for c in cat_rows if c.status == "Resolved")
        category_distribution.append(
            CategoryAnalyticsItem(
                category=cat,
                total=len(cat_rows),
                pending=len(cat_rows) - resolved_count,
                resolved=resolved_count,
            )
        )

    status_distribution = [
        DistributionItem(
            name=st,
            count=sum(1 for c in rows if c.status == st),
        )
        for st in COMPLAINT_STATUSES
    ]

    priority_distribution = [
        DistributionItem(
            name=pr,
            count=sum(1 for c in rows if c.priority == pr),
        )
        for pr in PRIORITY_LEVELS
    ]

    return AdminAnalyticsResponse(
        category_distribution=category_distribution,
        status_distribution=status_distribution,
        priority_distribution=priority_distribution,
    )
