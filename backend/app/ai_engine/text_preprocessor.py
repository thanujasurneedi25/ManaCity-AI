import re

STOPWORDS = frozenset(
    {
        "a",
        "an",
        "and",
        "are",
        "as",
        "at",
        "be",
        "been",
        "being",
        "by",
        "for",
        "from",
        "has",
        "have",
        "having",
        "in",
        "is",
        "it",
        "its",
        "of",
        "on",
        "or",
        "that",
        "the",
        "their",
        "there",
        "these",
        "this",
        "to",
        "was",
        "were",
        "will",
        "with",
    }
)

# Multi-word & single-word civic expression normalization for rule NLP and TF-IDF
PHRASE_REPLACEMENTS: tuple[tuple[str, str], ...] = (
    (r"\bbus\s+stand\b", "bus stop"),
    (r"\bstreet\s+lamp\b", "streetlight"),
    (r"\bstreet\s+light\b", "streetlight"),
    (r"\blamp\s+post\b", "streetlight pole"),
    (r"\bwater\s+logged\b", "waterlogging"),
    (r"\bwater\s+logging\b", "waterlogging"),
    (r"\bwaterlogged\b", "waterlogging"),
    (r"\bstorm\s+water\b", "stormwater"),
    (r"\bman\s+hole\b", "manhole"),
    (r"\bspeed\s+breaker\b", "speed bump"),
    (r"\bpot\s+hole\b", "pothole"),
    (r"\bdrinking\s+water\b", "water supply"),
    (r"\btap\s+water\b", "water supply"),
    (r"\bwater\s+line\b", "water pipeline"),
    (r"\bwater\s+pipe\b", "water pipeline"),
)

WORD_SYNONYMS: dict[str, str] = {
    "big": "large",
    "huge": "large",
    "massive": "large",
    "giant": "large",
    "beside": "near",
    "adjacent": "near",
    "opposite": "near",
    "outside": "near",
    "trash": "garbage",
    "rubbish": "garbage",
    "waste": "garbage",
    "litter": "garbage",
    "dustbin": "bin",
    "dustbins": "bin",
    "bins": "bin",
    "dumpster": "bin",
    "potholes": "pothole",
    "cracks": "crack",
    "cracked": "crack",
    "broken": "damage",
    "damaged": "damage",
    "roads": "road",
    "asphalt": "road",
    "pavement": "road",
    "drains": "drain",
    "drainage": "drain",
    "sewer": "drain",
    "sewage": "drain",
    "gutter": "drain",
    "clogged": "block",
    "blocked": "block",
    "choked": "block",
    "blockage": "block",
    "overflowing": "overflow",
    "overflowed": "overflow",
    "overflows": "overflow",
    "streetlights": "streetlight",
    "lights": "light",
    "poles": "pole",
    "flickering": "flicker",
    "leaking": "leak",
    "leakage": "leak",
    "leaks": "leak",
    "bursting": "burst",
    "pipes": "pipeline",
    "pipe": "pipeline",
    "pipelines": "pipeline",
    "mainline": "pipeline",
    "contaminated": "dirty",
    "muddy": "dirty",
}


def normalize_text(text: str | None) -> str:
    """Normalize raw text into clean, synonym-aligned space-separated tokens."""
    if not text or not isinstance(text, str):
        return ""

    cleaned = text.lower().strip()
    cleaned = re.sub(r"[^a-z0-9\s]", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()

    for pattern, replacement in PHRASE_REPLACEMENTS:
        cleaned = re.sub(pattern, replacement, cleaned)

    tokens: list[str] = []
    for token in cleaned.split():
        mapped = WORD_SYNONYMS.get(token, token)
        if mapped in STOPWORDS:
            continue
        if len(mapped) > 4 and mapped.endswith("ing"):
            mapped = mapped[:-3]
        elif len(mapped) > 4 and mapped.endswith("ed"):
            mapped = mapped[:-2]
        elif len(mapped) > 3 and mapped.endswith("s") and not mapped.endswith("ss"):
            mapped = mapped[:-1]
        mapped = WORD_SYNONYMS.get(mapped, mapped)
        if mapped and mapped not in STOPWORDS:
            tokens.append(mapped)

    return " ".join(tokens)


def normalize_locality(locality: str | None) -> str:
    if not locality or not isinstance(locality, str):
        return ""
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]", " ", locality.lower())).strip()
