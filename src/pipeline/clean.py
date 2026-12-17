"""Clean the Kisan Call Centre parquet into a searchable corpus.

Rule-based only (no models): drop junk rows, normalise questions, dedupe,
detect each answer's script from Unicode ranges, hold out rows for evaluation.

    python -m pipeline.clean            # reads data/kcc.parquet
"""

from __future__ import annotations

import re
from pathlib import Path

import numpy as np
import pandas as pd

from app.lang import answer_language

DATA = Path("data")
SEED = 7

JUNK_TYPES = {"weather", "market information"}
JUNK_ANSWER = re.compile(  # noqa
    r"^\s*(call|contact|transfer|kvk|helpline|please contact|connected to|call (dropped|disconnected))", re.I
)
JUNK_QUESTION = re.compile(r"weather|market (rate|price)|mandi (rate|price)|^\W*\d+\W*$|call (drop|disconnect)", re.I)
# Personal or account data (names, status lookups, phone numbers): never index it.
PERSONAL = re.compile(
    r"farmer name|father'?s? name|aadh?aa?r|account (no|number)|application status|transaction|status\s*[-:]|"
    r"registration (no|number)|beneficiary|\b[6-9]\d{9}\b|give him proper information",
    re.I,
)
FILLER =re.compile(r"^(farmer\s+)?(asked|asking|ask|wants?|want to know|query|information|info)\s+(about|on|regarding|for)?\s*", re.I)


def norm_question(q: str) -> str:
    q = re.sub(r"\s+", " ", str(q)).strip()
    q = FILLER.sub("", q)
    return q[:1].upper() + q[1:] if q else q


def title(s: str) -> str:
    s = str(s or "").strip()
    return "" if s.upper() in {"NA", "NAN", "0", "NONE", ""} else s.title()


def main() -> None:
    df = pd.read_parquet(DATA / "kcc.parquet")
    raw = len(df)

    # Region-month call volume from the raw rows (the radar normalises by it).
    vol = df.groupby(["StateName", "year", "month"]).size().rename("calls").reset_index()
    vol["state"] = vol["StateName"].map(title)
    vol[["state", "year", "month", "calls"]].to_parquet(DATA / "volume.parquet")

    df = df[~df["QueryType"].astype(str).str.strip().str.lower().isin(JUNK_TYPES)]
    df = df[~df["QueryType"].astype(str).str.fullmatch(r"\d+")]
    df = df[df["QueryText"].notna() & df["KccAns"].notna()]
    df = df[~df["QueryText"].astype(str).str.contains(JUNK_QUESTION)]
    ans = df["KccAns"].astype(str).str.strip()
    df = df[(ans.str.len() >= 25) & ~ans.str.contains(JUNK_ANSWER) & ~ans.str.contains(PERSONAL)]

    df = df.assign(
        question=df["QueryText"].map(norm_question),
        answer=df["KccAns"].astype(str).str.replace(r"\s+", " ", regex=True).str.strip(),
        state=df["StateName"].map(title),
        district=df["DistrictName"].map(title),
        crop=df["Crop"].map(title),
        qtype=df["QueryType"].map(title),
        sector=df["Sector"].map(title),
    )
    df = df[df["question"].str.len() >= 8]
    df["lang"] = [answer_language(a, s) for a, s in zip(df["answer"], df["state"])]

    key = df["question"].str.lower() + "\x00" + df["answer"].str.lower()
    df["dupes"] = key.map(key.value_counts())
    df = df.loc[~key.duplicated()].reset_index(drop=True)

    cols = ["question", "answer", "lang", "state", "district", "crop", "qtype", "sector", "year", "month", "dupes"]
    df = df[cols]
    df.to_parquet(DATA / "clean.parquet")
    print(f"raw {raw:,} -> clean unique {len(df):,}")
    print(df["lang"].value_counts().to_string())


if __name__ == "__main__":
    np.random.seed(SEED)
    main()
