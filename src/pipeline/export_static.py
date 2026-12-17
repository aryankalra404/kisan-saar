"""Export the precomputed answers that the web app (web/, Next.js) serves when no server is running.

The live server needs the Param 2 API for new questions. The static demo precomputes the
full Ask, Advisor and Radar results for every cached question with the same engine, so it
works without a server or an API key. Writes web/public/data/meta.json and web/public/data/r/.

    python -m pipeline.export_static
"""

from __future__ import annotations

import json
import shutil
from pathlib import Path

from app import param2
from app.search import Engine, QueryCache

WEB, SITE = Path("src/web"), Path("web/public/data")
ADVISOR_STATES = ["Punjab", "Gujarat", "Maharashtra", "Tamilnadu", "Telangana", "West Bengal", "Uttar Pradesh"]
ADVISOR_QUESTIONS = ["yellow rust in wheat", "pink bollworm in cotton", "white fly control in cotton",
                     "stem borer in paddy", "fertilizer dose for mustard", "late blight in potato"]
STATE_LANG = {"Punjab": "Punjabi", "Gujarat": "Gujarati", "Maharashtra": "Marathi", "Tamilnadu": "Tamil",
              "Telangana": "Telugu", "West Bengal": "Bengali", "Uttar Pradesh": ""}


def fnv1a(s: str) -> str:
    """Same hash as fnv1a() in index.html: 32-bit FNV-1a over UTF-8 bytes, hex."""
    h = 0x811C9DC5
    for b in s.encode("utf-8"):
        h = ((h ^ b) * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def key(kind: str, q: str, state: str = "", lang: str = "") -> str:
    return fnv1a(f"{kind}|{QueryCache.key(q)}|{state}|{lang}")


def main() -> None:
    eng = Engine()
    ex = json.loads((WEB / "examples.json").read_text(encoding="utf-8"))
    more = json.loads((WEB / "more_questions.json").read_text(encoding="utf-8"))
    more += json.loads((WEB / "extra_questions.json").read_text(encoding="utf-8"))
    common = json.loads((WEB / "common_kcc_questions.json").read_text(encoding="utf-8"))
    tests = json.loads(Path("evaluation/test_questions.json").read_text(encoding="utf-8"))
    ask_qs = list(dict.fromkeys([e["q"] for e in ex["ask"] + more] + [t["q"] for t in tests]))
    common = [q for q in dict.fromkeys(common) if q not in ask_qs]
    radar_qs = [e["q"] for e in ex["radar"]]

    if param2.available():
        eng.cache.warm(ask_qs + radar_qs + ADVISOR_QUESTIONS)
        eng.cache.save()

    if (SITE / "r").exists():
        shutil.rmtree(SITE / "r")
    (SITE / "r").mkdir(parents=True)
    listing = []

    def put(kind: str, q: str, res: dict, state: str = "", lang: str = "") -> None:
        if res.get("error"):
            return
        (SITE / "r" / f"{key(kind, q, state, lang)}.json").write_text(json.dumps(res, ensure_ascii=False), encoding="utf-8")

    for q in ask_qs:
        for state in [""]:
            put("ask", q, eng.ask(q), state)
        listing.append({"q": q, "kind": "ask"})
    for q in common:  # real frequent KCC questions: answerable, used for "closest question" suggestions
        if eng.cache.key(q) in eng.cache.vecs:
            put("ask", q, eng.ask(q))
            listing.append({"q": q, "kind": "common"})
    for q in radar_qs:
        put("radar", q, eng.radar(q))
        put("ask", q, eng.ask(q))
        listing.append({"q": q, "kind": "radar"})
    for q in ADVISOR_QUESTIONS:
        for s in ADVISOR_STATES:
            put("ask", q, eng.ask(q, state=s, want_lang=STATE_LANG[s]), s, STATE_LANG[s])
        listing.append({"q": q, "kind": "advisor"})

    meta = {
        "rows": len(eng.df),
        "states": ADVISOR_STATES,
        "all_states": sorted(s for s in eng.df["state"].unique() if s),
        "languages": eng.df["lang"].value_counts().to_dict(),
        "years": [int(eng.df["year"].min()), int(eng.df["year"].max())],
        "live_model": False,
        "static": True,
        "examples": {**ex, "more": more, "advisor": ADVISOR_QUESTIONS},
        "cached": listing,
    }
    (SITE / "meta.json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
    n = len(list((SITE / "r").glob("*.json")))
    print(f"site/: {n} precomputed results")


if __name__ == "__main__":
    main()
