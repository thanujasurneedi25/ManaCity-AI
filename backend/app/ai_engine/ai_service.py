from dataclasses import dataclass
from datetime import datetime, timezone

from app.ai_engine.classifier import ClassificationResult, classify_complaint
from app.ai_engine.duplicate_detector import (
    DEFAULT_SIMILARITY_THRESHOLD,
    ComplaintCandidate,
    DuplicateDetectionResult,
    detect_duplicates,
)
from app.ai_engine.priority_detector import PriorityResult, detect_priority
from app.ai_engine.text_preprocessor import normalize_text


@dataclass(frozen=True)
class AIAnalysisResult:
    normalized_text: str
    classification: ClassificationResult
    priority: PriorityResult
    duplicates: DuplicateDetectionResult
    processed_at: datetime


class AIIntelligenceService:
    """Central coordinator for ManaCity AI's local NLP, rule-based, and TF-IDF pipeline."""

    def analyze_complaint(
        self,
        *,
        title: str,
        description: str,
        locality: str,
        fallback_category: str | None,
        existing_complaints: list[ComplaintCandidate],
        has_image: bool = False,
        exclude_complaint_id: str | None = None,
        include_resolved_duplicates: bool = False,
        similarity_threshold: float = DEFAULT_SIMILARITY_THRESHOLD,
    ) -> AIAnalysisResult:
        normalized = normalize_text(f"{title or ''} {description or ''}")

        classification = classify_complaint(
            title=title,
            description=description,
            fallback_category=fallback_category,
        )

        effective_category = classification.resolved_category or fallback_category

        priority = detect_priority(
            title=title,
            description=description,
            category=effective_category,
            has_image=has_image,
        )

        duplicates = detect_duplicates(
            title=title,
            description=description,
            category=effective_category,
            locality=locality,
            existing_complaints=existing_complaints,
            exclude_complaint_id=exclude_complaint_id,
            include_resolved=include_resolved_duplicates,
            threshold=similarity_threshold,
        )

        return AIAnalysisResult(
            normalized_text=normalized,
            classification=classification,
            priority=priority,
            duplicates=duplicates,
            processed_at=datetime.now(timezone.utc),
        )


ai_service = AIIntelligenceService()
