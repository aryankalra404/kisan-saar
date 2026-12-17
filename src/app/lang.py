"""Script and language detection by Unicode ranges. A rule, not a model."""

from __future__ import annotations

SCRIPTS = {
    "Devanagari": (0x0900, 0x097F),
    "Bengali": (0x0980, 0x09FF),
    "Gurmukhi": (0x0A00, 0x0A7F),
    "Gujarati": (0x0A80, 0x0AFF),
    "Odia": (0x0B00, 0x0B7F),
    "Tamil": (0x0B80, 0x0BFF),
    "Telugu": (0x0C00, 0x0C7F),
    "Kannada": (0x0C80, 0x0CFF),
    "Malayalam": (0x0D00, 0x0D7F),
    "Arabic": (0x0600, 0x06FF),
    "Latin": (0x0041, 0x007A),
}

SCRIPT_LANG = {
    "Bengali": "Bengali",
    "Gurmukhi": "Punjabi",
    "Gujarati": "Gujarati",
    "Odia": "Odia",
    "Tamil": "Tamil",
    "Telugu": "Telugu",
    "Kannada": "Kannada",
    "Malayalam": "Malayalam",
    "Arabic": "Urdu",
    "Latin": "English",
}

# Devanagari covers several languages; the state breaks the tie.
DEVANAGARI_BY_STATE = {"Maharashtra": "Marathi", "Goa": "Konkani"}

# Language most farmers in a state write in, for advisor mode.
STATE_LANG = {
    "Punjab": "Punjabi", "Gujarat": "Gujarati", "Tamilnadu": "Tamil", "Tamil Nadu": "Tamil",
    "Andhra Pradesh": "Telugu", "Telangana": "Telugu", "Karnataka": "Kannada", "Kerala": "Malayalam",
    "West Bengal": "Bengali", "Tripura": "Bengali", "Odisha": "Odia", "Orissa": "Odia",
    "Maharashtra": "Marathi", "Assam": "Assamese",
}


def script_of(text: str) -> str:
    counts: dict[str, int] = {}
    for ch in str(text):
        o = ord(ch)
        for name, (lo, hi) in SCRIPTS.items():
            if lo <= o <= hi:
                counts[name] = counts.get(name, 0) + 1
                break
    if not counts:
        return "Latin"
    # Indian scripts win over Latin when they make up a real share of the letters.
    indic = {k: v for k, v in counts.items() if k != "Latin"}
    if indic:
        best = max(indic, key=indic.get)
        if indic[best] >= 0.3 * sum(counts.values()):
            return best
    return max(counts, key=counts.get)


def answer_language(text: str, state: str = "") -> str:
    s = script_of(text)
    if s == "Devanagari":
        return DEVANAGARI_BY_STATE.get(state, "Hindi")
    if s == "Bengali" and state == "Assam":
        return "Assamese"
    return SCRIPT_LANG.get(s, s)


def query_language(text: str) -> str:
    s = script_of(text)
    if s == "Devanagari":
        return "Hindi"  # Marathi and Hindi share the script; Hindi is the safe default for a query.
    return SCRIPT_LANG.get(s, s)
