"""Pick the search corpus and the held-out evaluation rows from data/clean.parquet.

Every regional-language answer is kept (capped for Hindi); English answers are sampled.
Held-out rows never enter the index, so evaluation queries can't find themselves.

    python -m pipeline.build_corpus
"""

from __future__ import annotations

from pathlib import Path

import pandas as pd

DATA = Path("data")
SEED = 7
CAPS = {"English": 35_000, "Hindi": 25_000}  # every other language is kept in full
HOLDOUT_PER_LANG = 250


def doc_text(q: str, a: str) -> str:
    return f"{q}\n{a[:600]}"


def main() -> None:
    df = pd.read_parquet(DATA / "clean.parquet")
    rng = SEED

    # Hold out rows for evaluation, spread over languages that have enough rows.
    hold = []
    for lang, g in df.groupby("lang"):
        if len(g) >= 1_000:
            hold.append(g.sample(HOLDOUT_PER_LANG, random_state=rng))
    hold = pd.concat(hold)
    rest = df.drop(hold.index)
    # Drop exact question duplicates of held-out rows from the index too, so retrieval isn't trivial.
    held_q = set(hold["question"].str.lower())
    rest = rest[~rest["question"].str.lower().isin(held_q)]

    parts = []
    for lang, g in rest.groupby("lang"):
        cap = CAPS.get(lang)
        parts.append(g.sample(min(cap, len(g)), random_state=rng) if cap else g)
    corpus = pd.concat(parts).sample(frac=1, random_state=rng).reset_index(drop=True)
    corpus["text"] = [doc_text(q, a) for q, a in zip(corpus["question"], corpus["answer"])]

    corpus.to_parquet(DATA / "corpus.parquet")
    hold.reset_index(drop=True).to_parquet(DATA / "holdout.parquet")
    print(f"corpus {len(corpus):,} rows, holdout {len(hold):,}")
    print(corpus["lang"].value_counts().to_string())


if __name__ == "__main__":
    main()
