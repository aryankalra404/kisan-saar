"""Check that Param 2 run locally (open weights) gives the same vectors as the event API.

    PYTHONPATH=src PARAM2_BACKEND=local python -m evaluation.check_local

Compares, text by text, local vectors against vectors the API returned during the event: 50 indexed
calls (documents) and 50 cached questions (queries). Also checks that the local query vector finds the
same top-10 calls in the index. Writes evaluation/local_check.json.
"""

from __future__ import annotations

import json
import os
import time
from pathlib import Path

import numpy as np

os.environ.setdefault("PARAM2_BACKEND", "local")

from app import param2  # noqa: E402
from app.search import Engine  # noqa: E402

N = 50
OUT = Path("evaluation/local_check.json")


def main() -> None:
    eng = Engine()
    rng = np.random.default_rng(0)

    # Documents: random indexed calls, embedded as-is (MC-1's input).
    idx = rng.choice(len(eng.df), N, replace=False)
    docs = eng.df["text"].iloc[idx].tolist()
    t = time.time()
    dv = param2.embed(docs)
    doc_s = (time.time() - t) / N
    api_docs = eng.vecs[idx].astype(np.float32)
    api_docs /= np.linalg.norm(api_docs, axis=1, keepdims=True)
    doc_cos = (dv * api_docs).sum(1)

    # Queries: cached questions, embedded with the query instruction (MC-3's input).
    keys = list(eng.cache.vecs)
    qs = [keys[i] for i in rng.choice(len(keys), N, replace=False)]
    t = time.time()
    qv = np.vstack([param2.embed([q], query=True) for q in qs])
    q_s = (time.time() - t) / N
    api_q = np.vstack([eng.cache.vecs[q] for q in qs]).astype(np.float32)
    api_q /= np.linalg.norm(api_q, axis=1, keepdims=True)
    q_cos = (qv * api_q).sum(1)

    # Same search results? Overlap of the top-10 indexed calls for each query.
    corpus = eng.vecs
    overlap = []
    for a, b in zip(qv, api_q):
        ta = set(np.argsort(-(corpus @ a.astype(corpus.dtype)))[:10])
        tb = set(np.argsort(-(corpus @ b.astype(corpus.dtype)))[:10])
        overlap.append(len(ta & tb) / 10)

    res = {
        "model": param2.LOCAL_MODEL,
        "n_docs": N,
        "n_queries": N,
        "doc_cosine_mean": round(float(doc_cos.mean()), 4),
        "doc_cosine_min": round(float(doc_cos.min()), 4),
        "query_cosine_mean": round(float(q_cos.mean()), 4),
        "query_cosine_min": round(float(q_cos.min()), 4),
        "top10_overlap_mean": round(float(np.mean(overlap)), 3),
        "seconds_per_doc": round(doc_s, 3),
        "seconds_per_query": round(q_s, 3),
    }
    OUT.write_text(json.dumps(res, indent=2))
    print(json.dumps(res, indent=2))


if __name__ == "__main__":
    main()
