"""Embed the corpus with Param 2 (model call MC-1). Batched, parallel, resumable.

Vectors are written in shards to vectors/shard_XXXXX.npy (float16), so a crash or a
restart only redoes unfinished shards.

    python -m pipeline.embed_corpus [--workers 6]
"""

from __future__ import annotations

import argparse
import os
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import numpy as np
import pandas as pd

from app.param2 import embed

DATA, VEC = Path("data"), Path("vectors")
SHARD, BATCH = 1024, 64


def do_shard(i: int, texts: list[str]) -> int:
    out = VEC / f"shard_{i:05d}.npy"
    if out.exists():
        return 0
    vecs = np.concatenate([embed(texts[j : j + BATCH], retries=10) for j in range(0, len(texts), BATCH)])
    tmp = VEC / f"shard_{i:05d}.{os.getpid()}.tmp.npy"
    np.save(tmp, vecs.astype(np.float16))
    tmp.rename(out)
    return len(texts)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--workers", type=int, default=6)
    ap.add_argument("--reverse", action="store_true", help="start from the last shard (run alongside a forward job)")
    args = ap.parse_args()
    VEC.mkdir(exist_ok=True)
    texts = pd.read_parquet(DATA / "corpus.parquet", columns=["text"])["text"].tolist()
    shards = [(i, texts[s : s + SHARD]) for i, s in enumerate(range(0, len(texts), SHARD))]
    if args.reverse:
        shards.reverse()
    t0, done = time.time(), 0
    for attempt in range(1, 6):  # a shard that fails is retried on the next pass
        todo = [(i, t) for i, t in shards if not (VEC / f"shard_{i:05d}.npy").exists()]
        if not todo:
            break
        with ThreadPoolExecutor(args.workers) as pool:
            futs = {pool.submit(do_shard, i, t): i for i, t in todo}
            for n, f in enumerate(as_completed(futs), 1):
                try:
                    done += f.result()
                except Exception as e:  # noqa: BLE001
                    print(f"shard {futs[f]} failed ({e}); will retry", flush=True)
                el = time.time() - t0
                print(f"pass {attempt} · {n}/{len(todo)} · {done:,} rows · {done / max(el, 1):.0f} rows/s", flush=True)
    left = sum(not (VEC / f"shard_{i:05d}.npy").exists() for i, _ in shards)
    print("all shards done" if not left else f"{left} shards still missing", flush=True)


if __name__ == "__main__":
    main()
