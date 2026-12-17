"""Dataset statistics for the web app's "Explore the data" dashboard. Counting only, no model calls.

    PYTHONPATH=src python -m pipeline.stats      # writes web/public/data/stats.json

Counts come from all cleaned calls (data/clean.parquet), weighted by `dupes` so a question asked
50 times counts 50 times. The served index is a language-balanced sample of these.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

import pandas as pd

OUT = Path("web/public/data/stats.json")
MONTHS_CROPS = 10


def short_crop(c: str) -> str:
    return re.sub(r"\s*\(.*?\)", "", c).strip()


def counts(df: pd.DataFrame, col: str, n: int | None = None, drop: tuple[str, ...] = ()) -> list[dict]:
    s = df[~df[col].isin(drop) & (df[col].astype(str).str.len() > 0)].groupby(col)["dupes"].sum()
    s = s.sort_values(ascending=False)
    if n:
        s = s.head(n)
    return [{"name": str(k), "calls": int(v)} for k, v in s.items()]


def main() -> None:
    df = pd.read_parquet("data/clean.parquet", columns=["lang", "state", "crop", "qtype", "sector", "year", "month", "dupes"])
    df = df[df["year"].between(2009, 2023)]
    df["crop"] = df["crop"].map(short_crop)
    by_year = df.groupby("year")["dupes"].sum()
    top = [c["name"] for c in counts(df, "crop", MONTHS_CROPS, drop=("Others", ""))]
    cm = df[df["crop"].isin(top)].groupby(["crop", "month"])["dupes"].sum().unstack(fill_value=0)
    cm = cm.reindex(index=top, columns=range(1, 13), fill_value=0)
    share = cm.div(cm.sum(axis=1), axis=0).round(4)
    stats = {
        "calls": int(df["dupes"].sum()),
        "unique": len(df),
        "years": [2009, 2023],
        "by_year": [{"name": str(int(y)), "calls": int(v)} for y, v in by_year.items()],
        "by_lang": counts(df, "lang"),
        "by_state": counts(df, "state"),
        "crops": counts(df, "crop", 12, drop=("Others", "")),
        "types": counts(df, "qtype", 10, drop=("Others", "")),
        "sectors": counts(df[df["sector"].isin(["Agriculture", "Horticulture", "Animal Husbandry", "Fisheries"])], "sector"),
        "season": {"crops": top, "share": share.values.tolist()},
    }
    OUT.write_text(json.dumps(stats, ensure_ascii=False))
    print(f"{OUT}: {stats['calls']:,} calls, {stats['unique']:,} unique")


if __name__ == "__main__":
    main()
