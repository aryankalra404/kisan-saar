"""The only model client in KisanSaar: Param 2 Embedding (BharatGen).

Every model call in the product goes through `embed()` in this file (see docs/MODEL_CALLS.md).

Two ways to run the same model:
- "api":   BharatGen's hosted endpoint (needs PARAM2_API_KEY). Used to build the index during the event.
- "local": the open weights, bharatgenai/Param2-Embedding-1.4B (Apache-2.0), run with transformers on
           this machine. No key and no end date. Needs `pip install -r requirements-local.txt`.
PARAM2_BACKEND picks one; by default "api" if a key is set, else "local".
"""

from __future__ import annotations

import os
import threading
import time

import httpx
import numpy as np
from dotenv import load_dotenv

load_dotenv()

URL = os.environ.get("PARAM2_API_URL", "https://api-3cf4b59f.bharatgen.com/v1/embeddings")
MODEL = os.environ.get("PARAM2_MODEL", "param2-embedding")
LOCAL_MODEL = os.environ.get("PARAM2_LOCAL_MODEL", "bharatgenai/Param2-Embedding-1.4B")

# The model card's instruction for queries; documents are embedded as-is.
INSTRUCTION = "Retrieve text based on user query."
QUERY_PREFIX = f"Instruct: {INSTRUCTION}\nQuery: "


def backend() -> str:
    b = os.environ.get("PARAM2_BACKEND", "").lower()
    if b in ("api", "local"):
        return b
    return "api" if os.environ.get("PARAM2_API_KEY") else "local"


def available() -> bool:
    if backend() == "api":
        return bool(os.environ.get("PARAM2_API_KEY"))
    try:
        import transformers  # noqa: F401

        return True
    except ImportError:
        return False


def embed(texts: list[str], *, query: bool = False, retries: int = 5, timeout: float = 120) -> np.ndarray:
    """Embed texts with Param 2 and return L2-normalised float32 vectors (one row per text)."""
    if backend() == "local":
        return _embed_local(texts, query=query)
    return _embed_api(texts, query=query, retries=retries, timeout=timeout)


def _embed_api(texts: list[str], *, query: bool, retries: int, timeout: float) -> np.ndarray:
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


_local: tuple | None = None
_lock = threading.Lock()


def _load_local():
    global _local
    with _lock:
        if _local is None:
            import torch
            from transformers import AutoModel, AutoTokenizer

            tok = AutoTokenizer.from_pretrained(LOCAL_MODEL, trust_remote_code=True)
            dtype = torch.float32 if os.environ.get("PARAM2_DTYPE") == "float32" else torch.bfloat16
            model = AutoModel.from_pretrained(LOCAL_MODEL, trust_remote_code=True, dtype=dtype).eval()
            if torch.cuda.is_available():
                model = model.to("cuda")
            torch.set_num_threads(max(1, os.cpu_count() or 1))
            _local = (model, tok)
    return _local


def _embed_local(texts: list[str], *, query: bool) -> np.ndarray:
    import torch

    model, tok = _load_local()
    # Queries carry the same instruction as the API calls (inline), so local query vectors match the
    # index built through the API; documents get no instruction, as the model card says.
    inputs = [(QUERY_PREFIX + t) if query else t for t in texts]
    with _lock, torch.inference_mode():
        v = model.encode(inputs, tok, max_length=512)
    v = np.asarray(v, dtype=np.float32)
    return v / np.linalg.norm(v, axis=1, keepdims=True).clip(1e-9)
