"""Join the embedding shards into vectors/corpus.npy and cache every example query vector.

    python -m pipeline.finalize
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd

from app.search import QueryCache

VEC = Path("vectors")


def main() -> None:
    n = len(pd.read_parquet("data/corpus.parquet", columns=["question"]))
    shards = sorted((p for p in VEC.glob("shard_[0-9]*.npy") if ".tmp" not in p.name), key=lambda p: int(p.stem.split("_")[1]))
    vecs = np.concatenate([np.load(p) for p in shards])
    assert len(vecs) == n, f"{len(vecs)} vectors for {n} rows: embedding isn't finished"
    np.save(VEC / "corpus.npy", vecs.astype(np.float16))
    print(f"vectors/corpus.npy: {vecs.shape}")

    ex = json.loads(Path("src/web/examples.json").read_text(encoding="utf-8"))
    tests = json.loads(Path("evaluation/test_questions.json").read_text(encoding="utf-8"))
    cache = QueryCache()
    cache.warm([e["q"] for e in ex["ask"] + ex["radar"]] + [t["q"] for t in tests])
    cache.save()
    print(f"cache/queries.npz: {len(cache.vecs)} query vectors")


if __name__ == "__main__":
    main()
