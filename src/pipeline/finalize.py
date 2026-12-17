"""Join the embedding shards into the served index and cache every example query vector.

Writes data/index.parquet (the rows that have a vector) and vectors/corpus.npy (aligned).
With --partial, rows whose shard is missing are left out instead of failing.

    python -m pipeline.finalize [--partial]
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd

from app.search import QueryCache
from pipeline.embed_corpus import SHARD

VEC = Path("vectors")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--partial", action="store_true")
    args = ap.parse_args()

    corpus = pd.read_parquet("data/corpus.parquet")
    n_shards = -(-len(corpus) // SHARD)
    parts, rows = [], []
    for i in range(n_shards):
        p = VEC / f"shard_{i:05d}.npy"
        if not p.exists():
            if not args.partial:
                raise SystemExit(f"{p} is missing: embedding isn't finished (or pass --partial)")
            continue
        parts.append(np.load(p))
        rows.append(corpus.iloc[i * SHARD : (i + 1) * SHARD])
    vecs, index = np.concatenate(parts), pd.concat(rows).reset_index(drop=True)
    assert len(vecs) == len(index)
    np.save(VEC / "corpus.npy", vecs.astype(np.float16))
    index.drop(columns=["text"]).assign(text=index["text"]).to_parquet("data/index.parquet")
    print(f"index: {len(index):,} of {len(corpus):,} rows, vectors {vecs.shape}")

    ex = json.loads(Path("src/web/examples.json").read_text(encoding="utf-8"))
    tests = json.loads(Path("evaluation/test_questions.json").read_text(encoding="utf-8"))
    cache = QueryCache()
    cache.warm([e["q"] for e in ex["ask"] + ex["radar"]] + [t["q"] for t in tests])
    cache.save()
    print(f"cache/queries.npz: {len(cache.vecs)} query vectors")


if __name__ == "__main__":
    main()
