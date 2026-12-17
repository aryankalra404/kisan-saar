"""Download the prebuilt KisanSaar index instead of rebuilding it (no model calls, ~415 MB).

    PYTHONPATH=src python -m pipeline.fetch_index

Fetches, from this repository's GitHub release `index-v1`, the files `pipeline.finalize` would write:
data/index.parquet (91,231 cleaned KCC calls), vectors/corpus.npy (their Param 2 vectors, float16) and
cache/queries.npz (Param 2 vectors of the example, test and precomputed questions).
"""

from __future__ import annotations

import sys
from pathlib import Path

import httpx

BASE = "https://github.com/aryankalra404/kisan-saar/releases/download/index-v1/"
FILES = {
    "index.parquet": Path("data/index.parquet"),
    "corpus.npy": Path("vectors/corpus.npy"),
    "queries.npz": Path("cache/queries.npz"),
}


def main() -> None:
    for name, dest in FILES.items():
        if dest.exists():
            print(f"{dest}: already there")
            continue
        dest.parent.mkdir(parents=True, exist_ok=True)
        tmp = dest.with_suffix(dest.suffix + ".part")
        with httpx.stream("GET", BASE + name, follow_redirects=True, timeout=120) as r:
            r.raise_for_status()
            total = int(r.headers.get("content-length", 0))
            done = 0
            with tmp.open("wb") as f:
                for chunk in r.iter_bytes(1 << 20):
                    f.write(chunk)
                    done += len(chunk)
                    if total:
                        sys.stdout.write(f"\r{dest}: {done * 100 // total}% of {total >> 20} MB")
                        sys.stdout.flush()
        tmp.rename(dest)
        print(f"\r{dest}: done ({done >> 20} MB)          ")


if __name__ == "__main__":
    main()
