from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai_engine import ComplaintCandidate, ai_service
from app.database import get_db
from app.dependencies import get_current_user
from app.models import Complaint, User
from app.schemas import AIAnalysisSummary, AIAnalyzeRequest, SimilarComplaintItem

router = APIRouter(prefix="/api/ai", tags=["AI Intelligence Engine"])


@router.post("/analyze", response_model=AIAnalysisSummary)
def analyze_complaint_draft(
    payload: AIAnalyzeRequest,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Analyze complaint text locally using rule-based NLP classification,
    rule-based priority detection, and Scikit-learn TF-IDF duplicate similarity
    without persisting a new complaint record.
    """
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

    result = ai_service.analyze_complaint(
        title=payload.title,
        description=payload.description,
        locality=payload.locality,
        fallback_category=payload.category,
        existing_complaints=candidates,
        has_image=False,
    )

    return AIAnalysisSummary(
        predicted_category=result.classification.predicted_category,
        resolved_category=result.classification.resolved_category,
        confidence=result.classification.confidence,
        confidence_label=result.classification.confidence_label,
        is_uncertain=result.classification.is_uncertain,
        classification_reason=result.classification.reason,
        suggested_priority=result.priority.priority,
        priority_reason=result.priority.reason,
        is_potential_duplicate=result.duplicates.is_potential_duplicate,
        duplicate_note=result.duplicates.note,
        similar_complaints=[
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
            for m in result.duplicates.matches
        ],
        processed_at=result.processed_at,
    )
