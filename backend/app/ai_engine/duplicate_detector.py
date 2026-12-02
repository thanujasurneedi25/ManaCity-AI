from dataclasses import dataclass

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.ai_engine.text_preprocessor import normalize_locality, normalize_text


@dataclass(frozen=True)
class ComplaintCandidate:
    complaint_id: str
    title: str
    description: str
    category: str
    locality: str
    landmark: str
    status: str


@dataclass(frozen=True)
class SimilarComplaintMatch:
    complaint_id: str
    title: str
    locality: str
    category: str
    status: str
    similarity_score: float  # 0.0 - 1.0
    similarity_percent: int
    same_locality: bool


@dataclass(frozen=True)
class DuplicateDetectionResult:
    is_potential_duplicate: bool
    threshold: float
    matches: list[SimilarComplaintMatch]
    note: str


DEFAULT_SIMILARITY_THRESHOLD = 0.38


def _nearby_or_same_locality(loc_a: str, loc_b: str) -> bool:
    norm_a = normalize_locality(loc_a)
    norm_b = normalize_locality(loc_b)
    if not norm_a or not norm_b:
        return False
    return norm_a == norm_b or norm_a in norm_b or norm_b in norm_a


def detect_duplicates(
    title: str,
    description: str,
    category: str | None,
    locality: str,
    existing_complaints: list[ComplaintCandidate],
    *,
    exclude_complaint_id: str | None = None,
    include_resolved: bool = False,
    threshold: float = DEFAULT_SIMILARITY_THRESHOLD,
    top_k: int = 5,
) -> DuplicateDetectionResult:
    """
    Detect potentially duplicate complaints using Scikit-learn TF-IDF + cosine similarity.
    Note: Cosine similarity measures textual overlap, not proof of identical physical incidents.
    """
    query_norm = normalize_text(f"{title or ''} {description or ''}")
    if not query_norm or not existing_complaints:
        return DuplicateDetectionResult(
            is_potential_duplicate=False,
            threshold=threshold,
            matches=[],
            note="No comparable existing complaints available for TF-IDF similarity check.",
        )

    # Filter out self, optionally resolved complaints, and unrelated categories
    filtered: list[ComplaintCandidate] = []
    for item in existing_complaints:
        if exclude_complaint_id and item.complaint_id == exclude_complaint_id:
            continue
        if not include_resolved and item.status == "Resolved":
            continue
        if category and item.category != category:
            continue
        if normalize_text(f"{item.title} {item.description}"):
            filtered.append(item)

    if not filtered:
        return DuplicateDetectionResult(
            is_potential_duplicate=False,
            threshold=threshold,
            matches=[],
            note="No active complaints in the same category matched for comparison.",
        )

    corpus = [query_norm] + [
        normalize_text(f"{c.title} {c.description}") for c in filtered
    ]

    try:
        vectorizer = TfidfVectorizer(ngram_range=(1, 2), min_df=1)
        tfidf_matrix = vectorizer.fit_transform(corpus)
        similarities = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()
    except ValueError:
        return DuplicateDetectionResult(
            is_potential_duplicate=False,
            threshold=threshold,
            matches=[],
            note="Insufficient vocabulary overlap for TF-IDF vectorization.",
        )

    matches: list[SimilarComplaintMatch] = []
    for candidate, raw_sim in zip(filtered, similarities):
        same_loc = _nearby_or_same_locality(locality, candidate.locality)
        # Small locality proximity adjustment when both text and locality align
        adjusted_sim = float(raw_sim)
        if same_loc and adjusted_sim >= 0.25:
            adjusted_sim = min(1.0, adjusted_sim + 0.08)

        if adjusted_sim >= threshold:
            matches.append(
                SimilarComplaintMatch(
                    complaint_id=candidate.complaint_id,
                    title=candidate.title,
                    locality=candidate.locality,
                    category=candidate.category,
                    status=candidate.status,
                    similarity_score=round(adjusted_sim, 3),
                    similarity_percent=int(round(adjusted_sim * 100)),
                    same_locality=same_loc,
                )
            )

    matches.sort(key=lambda m: m.similarity_score, reverse=True)
    top_matches = matches[:top_k]

    if top_matches:
        return DuplicateDetectionResult(
            is_potential_duplicate=True,
            threshold=threshold,
            matches=top_matches,
            note=(
                f"TF-IDF cosine similarity found {len(top_matches)} potentially similar "
                f"complaint(s) above {int(threshold * 100)}% textual similarity. "
                "Requires administrator review to confirm physical duplication."
            ),
        )

    return DuplicateDetectionResult(
        is_potential_duplicate=False,
        threshold=threshold,
        matches=[],
        note="No potentially duplicate complaints exceeded the TF-IDF similarity threshold.",
    )
