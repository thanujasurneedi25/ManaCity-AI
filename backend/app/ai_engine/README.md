# ManaCity AI – Phase 3 Local AI Intelligence Engine

The AI Intelligence Engine (`backend/app/ai_engine/`) runs **100% locally** using Python, regular expressions, rule-based NLP, and Scikit-learn — with zero external or paid AI API dependencies.

## Modules

1. **`text_preprocessor.py`**
   - Lowercases and strips punctuation safely (gracefully handles empty or unexpected inputs).
   - Normalizes common civic phrases and synonyms (`bus stand` → `bus stop`, `big` → `large`, `beside` → `near`, `street lamp` → `streetlight`, `waterlogged` → `waterlogging`, etc.) and filters stopwords.

2. **`classifier.py` — Rule-Based NLP Classification** *(Not an ML model)*
   - Matches normalized and raw complaint text against weighted keyword/phrase dictionaries across the 5 civic categories (`Road Damage`, `Garbage Management`, `Drainage Problems`, `Streetlight Issues`, `Water Supply`).
   - Computes a matching-strength confidence indicator (`0.00–0.98`) and explanation (`matched_keywords`).
   - When descriptions are empty or ambiguous (below threshold or narrow margin), sets `predicted_category = None` (`is_uncertain = True`) and retains the citizen's selected category as fallback without inventing a prediction.

3. **`priority_detector.py` — Rule-Based Priority Detection** *(Not an ML model)*
   - Evaluates title, description, category, and severity indicators to suggest `Low`, `Medium`, `High`, or `Critical`.
   - Always emits a transparent human-readable reason (`priority_reason`) and explicitly notes when urgent safety-hazard terms require human assessment (never claiming independent verification of physical danger).

4. **`duplicate_detector.py` — Scikit-learn TF-IDF + Cosine Similarity**
   - Uses `TfidfVectorizer(ngram_range=(1, 2))` and `cosine_similarity` against active SQLite complaints in the same category.
   - Excludes `Resolved` complaints by default while offering an admin endpoint (`GET /api/admin/complaints/{id}/duplicates?include_resolved=true`) for historical inspection.
   - Flags potentially similar complaints with complaint IDs, locations, and similarity percentages. Never auto-merges or deletes records; administrators confirm or dismiss duplicates.

5. **`ai_service.py`**
   - Central orchestrator combining preprocessing, classification, priority detection, and duplicate detection in `ai_service.analyze_complaint(...)`.
