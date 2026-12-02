from dataclasses import dataclass
import re

from app.ai_engine.text_preprocessor import normalize_text

# Rule-based NLP keyword & phrase dictionaries per civic category.
# Higher weights reflect stronger domain specificity.
CATEGORY_KEYWORDS: dict[str, list[tuple[str, float]]] = {
    "Road Damage": [
        ("pothole", 3.5),
        ("speed bump", 3.0),
        ("cave in", 3.0),
        ("sinkhole", 3.0),
        ("road damage", 3.5),
        ("rebar", 2.5),
        ("road", 2.0),
        ("highway", 2.0),
        ("footpath", 1.8),
        ("junction", 1.5),
        ("traffic", 1.2),
        ("crack", 1.8),
        ("damage", 1.4),
        ("uneven", 1.5),
        ("tar", 1.8),
        ("median", 1.6),
    ],
    "Garbage Management": [
        ("garbage", 3.5),
        ("compactor", 3.0),
        ("illegal dump", 3.2),
        ("dump", 2.5),
        ("bin", 2.5),
        ("sanitation", 2.5),
        ("debris", 2.4),
        ("rubble", 2.2),
        ("stink", 1.8),
        ("odor", 1.4),
        ("pickup", 1.5),
        ("collection", 1.5),
        ("stray", 1.2),
        ("sweep", 1.8),
    ],
    "Drainage Problems": [
        ("waterlogging", 3.5),
        ("stormwater", 3.5),
        ("manhole", 3.5),
        ("drain", 3.2),
        ("catch pit", 3.0),
        ("stagnant water", 3.0),
        ("clog", 2.5),
        ("silt", 2.2),
        ("grate", 2.2),
        ("grille", 2.2),
        ("flood", 2.0),
        ("block", 1.6),
        ("overflow", 1.3),
        ("mosquito", 1.5),
    ],
    "Streetlight Issues": [
        ("streetlight", 3.8),
        ("led", 2.5),
        ("lamp", 2.5),
        ("bulb", 2.5),
        ("dark", 2.2),
        ("darkness", 2.4),
        ("unlit", 2.8),
        ("flicker", 2.8),
        ("pole", 2.0),
        ("feeder", 2.0),
        ("wiring", 2.0),
        ("junction box", 2.2),
        ("light", 1.8),
        ("night", 1.2),
    ],
    "Water Supply": [
        ("water supply", 3.8),
        ("water pipeline", 3.8),
        ("pipeline", 3.0),
        ("water pressure", 3.2),
        ("low pressure", 2.8),
        ("potable", 2.8),
        ("reservoir", 2.5),
        ("valve", 2.6),
        ("burst", 2.4),
        ("leak", 2.5),
        ("tanker", 2.2),
        ("water", 2.0),
        ("supply", 1.6),
        ("dirty", 1.3),
        ("contamination", 2.4),
    ],
}


@dataclass(frozen=True)
class ClassificationResult:
    predicted_category: str | None
    resolved_category: str | None
    confidence: float
    confidence_label: str
    is_uncertain: bool
    matched_keywords: list[str]
    reason: str


def _score_category(
    raw_lower: str,
    normalized: str,
    keywords: list[tuple[str, float]],
) -> tuple[float, list[str]]:
    score = 0.0
    matched: list[str] = []
    combined_search = f"{raw_lower} {normalized}"

    for term, weight in keywords:
        pattern = rf"\b{re.escape(term)}\b"
        if re.search(pattern, combined_search):
            score += weight
            matched.append(term)

    return score, matched


def classify_complaint(
    title: str,
    description: str,
    fallback_category: str | None = None,
) -> ClassificationResult:
    """
    Rule-based NLP keyword classifier.
    Returns predicted_category=None when input is empty or ambiguous rather than inventing one.
    """
    raw_text = f"{title or ''} {description or ''}".strip()
    if not raw_text:
        return ClassificationResult(
            predicted_category=None,
            resolved_category=fallback_category,
            confidence=0.0,
            confidence_label="Low",
            is_uncertain=True,
            matched_keywords=[],
            reason="No text provided for rule-based classification; retained fallback category.",
        )

    raw_lower = raw_text.lower()
    normalized = normalize_text(raw_text)

    scores: list[tuple[str, float, list[str]]] = []
    for category, kw_list in CATEGORY_KEYWORDS.items():
        cat_score, matched = _score_category(raw_lower, normalized, kw_list)
        scores.append((category, cat_score, matched))

    scores.sort(key=lambda item: item[1], reverse=True)
    top_cat, top_score, top_matches = scores[0]
    second_score = scores[1][1] if len(scores) > 1 else 0.0
    total_score = sum(item[1] for item in scores)

    if top_score < 2.0 or (top_score - second_score < 0.8 and top_score < 4.5):
        return ClassificationResult(
            predicted_category=None,
            resolved_category=fallback_category,
            confidence=round(min(0.45, top_score / 8.0), 2) if top_score > 0 else 0.0,
            confidence_label="Uncertain",
            is_uncertain=True,
            matched_keywords=top_matches,
            reason=(
                "Description is ambiguous or lacks strong category keywords; "
                "using citizen-selected category as fallback."
            ),
        )

    share = top_score / total_score if total_score > 0 else 0.0
    margin_bonus = min(0.25, (top_score - second_score) / 10.0)
    confidence = round(min(0.98, max(0.52, 0.45 * share + 0.35 + margin_bonus)), 2)

    if confidence >= 0.8:
        label = "High"
    elif confidence >= 0.62:
        label = "Medium"
    else:
        label = "Low"

    return ClassificationResult(
        predicted_category=top_cat,
        resolved_category=top_cat,
        confidence=confidence,
        confidence_label=label,
        is_uncertain=False,
        matched_keywords=top_matches,
        reason=(
            f"Rule-based NLP matched {len(top_matches)} keyword(s) "
            f"({', '.join(top_matches[:4])}) for {top_cat}."
        ),
    )
