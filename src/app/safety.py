"""Rule-based safety flag: does an answer name a pesticide that India has banned or restricted?

The list is hand-made from the Government of India's banned / restricted pesticide orders
(DPPQS / CIB&RC, ppqs.gov.in). Matching is plain substring search, so it is not a model.
"""

from __future__ import annotations

import csv
from functools import lru_cache
from pathlib import Path

LIST = Path(__file__).with_name("banned_pesticides.csv")


@lru_cache(maxsize=1)
def _entries() -> list[tuple[str, str, str]]:
    rows = []
    with LIST.open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            for spelling in r["spellings"].split("|"):
                if spelling.strip():
                    rows.append((spelling.strip().lower(), r["name"], r["status"]))
    return rows


def flags(text: str) -> list[dict]:
    t = str(text).lower()
    seen, out = set(), []
    for spelling, name, status in _entries():
        if spelling in t and name not in seen:
            seen.add(name)
            out.append({"name": name, "status": status})
    return out
