"""The only model client in KisanSaar: Param 2 Embedding (BharatGen).

Every model call in the product goes through `embed()` in this file (see docs/MODEL_CALLS.md).
"""

from __future__ import annotations

import os
import time

import httpx
import numpy as np
from dotenv import load_dotenv

load_dotenv()

URL = os.environ.get("PARAM2_API_URL", "https://api-3cf4b59f.bharatgen.com/v1/embeddings")
MODEL = os.environ.get("PARAM2_MODEL", "param2-embedding")

# The model card's instruction for queries; documents are embedded as-is.
QUERY_PREFIX = "Instruct: Retrieve text based on user query.\nQuery: "


def available() -> bool:
    return bool(os.environ.get("PARAM2_API_KEY"))


def embed(texts: list[str], *, query: bool = False, retries: int = 5, timeout: float = 120) -> np.ndarray:
    """Embed texts with Param 2 and return L2-normalised float32 vectors (one row per text)."""
    key = os.environ.get("PARAM2_API_KEY")
    if not key:
        raise RuntimeError("PARAM2_API_KEY is not set")
    inputs = [(QUERY_PREFIX + t) if query else t for t in texts]
    body = {"model": MODEL, "input": inputs}
    for attempt in range(retries):
        try:
            r = httpx.post(URL, json=body, headers={"Authorization": f"Bearer {key}"}, timeout=timeout)
            if r.status_code == 200:
                data = sorted(r.json()["data"], key=lambda d: d["index"])
                v = np.asarray([d["embedding"] for d in data], dtype=np.float32)
                return v / np.linalg.norm(v, axis=1, keepdims=True).clip(1e-9)
            if r.status_code < 500 and r.status_code != 429:
                raise RuntimeError(f"Param 2 API {r.status_code}: {r.text[:200]}")
        except (httpx.TransportError, httpx.TimeoutException):
            pass
        time.sleep(2**attempt)
    raise RuntimeError("Param 2 API failed after retries")
