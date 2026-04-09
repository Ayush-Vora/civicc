from flask import Flask, request, jsonify
from flask_cors import CORS
from textblob import TextBlob
import re

app = Flask(__name__)
CORS(app)

# ─── Civic Category Keywords ──────────────────────────────────────────────────

CATEGORIES = {
    'electricity': {
        'keywords': [
            'electricity', 'electric', 'power', 'light', 'bulb', 'wire',
            'transformer', 'outage', 'blackout', 'voltage', 'short circuit',
            'streetlight', 'street light', 'pole', 'no power', 'load shedding'
        ],
        'base_priority': 6
    },
    'water': {
        'keywords': [
            'water', 'pipe', 'leak', 'leakage', 'tap', 'supply', 'drain',
            'sewage', 'flood', 'drainage', 'overflow', 'contamination',
            'dirty water', 'no water', 'waterlog', 'puddle', 'clog'
        ],
        'base_priority': 6
    },
    'road': {
        'keywords': [
            'road', 'pothole', 'street', 'bridge', 'footpath', 'pavement',
            'traffic', 'signal', 'crack', 'broken road', 'damaged road',
            'manhole', 'divider', 'speed breaker', 'construction', 'blockage'
        ],
        'base_priority': 5
    },
    'cleanliness': {
        'keywords': [
            'garbage', 'trash', 'waste', 'dirty', 'clean', 'filth', 'smell',
            'stench', 'litter', 'dust', 'sweeping', 'collection', 'bin',
            'open defecation', 'sewage smell', 'hygiene', 'sanitation', 'rats', 'insects'
        ],
        'base_priority': 4
    },
}


# ─── Category Detection ───────────────────────────────────────────────────────

def detect_category(text_lower: str) -> str:
    """Return the best-matching civic category, or 'general'."""
    scores = {}
    for cat, info in CATEGORIES.items():
        hits = sum(1 for kw in info['keywords'] if kw in text_lower)
        if hits:
            scores[cat] = hits
    if not scores:
        return 'general'
    return max(scores, key=scores.get)


# ─── Priority Scoring ─────────────────────────────────────────────────────────

def compute_priority(category: str, polarity: float, subjectivity: float) -> int:
    """
    Priority 1–10 based on:
    - Category base score
    - Sentiment negativity (more negative → higher priority)
    - Subjectivity (highly opinionated text → slight reduction)
    """
    base = CATEGORIES.get(category, {}).get('base_priority', 3)

    # Sentiment boost: scale negative polarity (-1 to 0) → 0 to +3
    sentiment_boost = 0
    if polarity < 0:
        sentiment_boost = int(abs(polarity) * 3)

    # Subjectivity penalty: very opinionated posts are slightly deprioritised
    subjectivity_penalty = 1 if subjectivity > 0.85 else 0

    score = base + sentiment_boost - subjectivity_penalty
    return min(10, max(1, score))


# ─── Routes ───────────────────────────────────────────────────────────────────

@app.route('/', methods=['GET'])
def health_check():
    return jsonify({
        "status": "AI Service Running",
        "model": "TextBlob NLP (free, local)",
        "categories": list(CATEGORIES.keys())
    })


@app.route('/analyze', methods=['POST'])
def analyze():
    try:
        data = request.get_json()
        if not data or 'text' not in data:
            return jsonify({'error': 'No text provided'}), 400

        text: str = data['text']
        text_lower = text.lower()

        # ── TextBlob Sentiment ────────────────────────────────────────────────
        blob = TextBlob(text)
        polarity     = blob.sentiment.polarity      # -1.0 to +1.0
        subjectivity = blob.sentiment.subjectivity  #  0.0 to +1.0

        if polarity > 0.1:
            sentiment_label = 'Positive'
        elif polarity < -0.1:
            sentiment_label = 'Negative'
        else:
            sentiment_label = 'Neutral'

        # ── Category ─────────────────────────────────────────────────────────
        category = detect_category(text_lower)

        # ── Priority Score ────────────────────────────────────────────────────
        priority = compute_priority(category, polarity, subjectivity)

        # ── Key Phrases ───────────────────────────────────────────────────────
        key_phrases = list(set(str(np) for np in blob.noun_phrases))[:8]

        return jsonify({
            'sentiment':    sentiment_label,
            'score':        round(polarity, 4),
            'subjectivity': round(subjectivity, 4),
            'priority':     priority,
            'category':     category,
            'key_phrases':  key_phrases,
        }), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
