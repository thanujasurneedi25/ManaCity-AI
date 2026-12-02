from dataclasses import dataclass
import re

CRITICAL_TERMS: tuple[str, ...] = (
    "open manhole",
    "missing manhole",
    "manhole cover missing",
    "live wire",
    "exposed wire",
    "exposed wiring",
    "electric shock",
    "electrocution",
    "sparking",
    "sinkhole",
    "collapsed",
    "cave in",
    "accident",
    "life threatening",
    "immediate hazard",
    "public safety hazard",
    "emergency",
    "burst main",
    "flooding",
)

HIGH_TERMS: tuple[str, ...] = (
    "major",
    "severe",
    "several days",
    "multiple",
    "continuous",
    "continuously",
    "overflowing",
    "large pothole",
    "deep pothole",
    "arterial",
    "main road",
    "highway",
    "bus stop",
    "bus stand",
    "metro",
    "hospital",
    "school",
    "public area",
    "traffic",
    "dark",
    "darkness",
    "no water",
    "entire street",
    "waterlogging",
    "water leakage",
    "leaking continuously",
)

LOW_TERMS: tuple[str, ...] = (
    "minor",
    "small",
    "slight",
    "slightly",
    "cosmetic",
    "faded",
    "dim",
    "occasional",
    "routine",
)


@dataclass(frozen=True)
class PriorityResult:
    priority: str
    reason: str
    matched_signals: list[str]


def _find_matches(text: str, phrases: tuple[str, ...]) -> list[str]:
    matches: list[str] = []
    for phrase in phrases:
        if re.search(rf"\b{re.escape(phrase)}\b", text):
            matches.append(phrase)
    return matches


def detect_priority(
    title: str,
    description: str,
    category: str | None = None,
    has_image: bool = False,
) -> PriorityResult:
    """
    Transparent rule-based priority detector.
    Recommends priority from textual severity indicators and category impact;
    does not independently verify physical real-world danger.
    """
    combined = f"{title or ''} {description or ''}".lower().strip()
    if not combined:
        return PriorityResult(
            priority="Medium",
            reason="Defaulted to Medium priority due to empty text; awaiting officer review.",
            matched_signals=[],
        )

    critical_hits = _find_matches(combined, CRITICAL_TERMS)
    if critical_hits:
        return PriorityResult(
            priority="Critical",
            reason=(
                f"Suggested Critical based on reported urgent safety-hazard terms "
                f"({', '.join(critical_hits[:3])}); requires prompt human assessment."
            ),
            matched_signals=critical_hits,
        )

    high_hits = _find_matches(combined, HIGH_TERMS)
    low_hits = _find_matches(combined, LOW_TERMS)

    # Small/minor qualifier explicitly moderates non-critical waste or maintenance reports
    if low_hits and not (
        any(t in combined for t in ("burst", "hospital", "school", "highway", "darkness"))
    ):
        if category == "Garbage Management" and "small" in low_hits:
            return PriorityResult(
                priority="Medium",
                reason=(
                    "Suggested Medium for localized garbage accumulation; standard sanitation pickup required."
                ),
                matched_signals=low_hits,
            )
        return PriorityResult(
            priority="Low",
            reason=(
                f"Suggested Low based on minor-impact indicators ({', '.join(low_hits[:3])}) "
                "without widespread disruption keywords."
            ),
            matched_signals=low_hits,
        )

    if len(high_hits) >= 2 or (
        len(high_hits) == 1
        and category in ("Water Supply", "Drainage Problems", "Road Damage", "Streetlight Issues")
    ):
        return PriorityResult(
            priority="High",
            reason=(
                f"Suggested High due to infrastructure disruption indicators "
                f"({', '.join(high_hits[:3])}) affecting {category or 'public services'}."
            ),
            matched_signals=high_hits,
        )

    if category == "Water Supply" and ("leak" in combined or "pipeline" in combined):
        return PriorityResult(
            priority="High",
            reason="Suggested High because active water pipeline leaks cause continuous utility loss.",
            matched_signals=["pipeline leak"],
        )

    evidence_note = " Supporting photo attached." if has_image else ""
    return PriorityResult(
        priority="Medium",
        reason=(
            f"Suggested Medium as a standard {category or 'civic'} service request "
            f"without acute safety-hazard keywords.{evidence_note}"
        ),
        matched_signals=[],
    )
