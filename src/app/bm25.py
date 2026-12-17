"""Okapi BM25 keyword scores over the index (plain maths, not a model).

Used two ways: as the evaluation baseline, and blended with Param 2 similarity in the
hybrid ranking (see search.py), which helps where a farmer's words appear verbatim.
"""

from __future__ import annotations

import re
from collections import Counter

import numpy as np
import scipy.sparse as sp

TOKEN = re.compile(r"\w+", re.U)


class BM25:
    def __init__(self, docs: list[str], k1: float = 1.5, b: float = 0.75):
        self.vocab: dict[str, int] = {}
        rows, cols, vals = [], [], []
        lens = np.zeros(len(docs))
        for i, d in enumerate(docs):
            c = Counter(TOKEN.findall(d.lower()))
            lens[i] = sum(c.values())
            for t, n in c.items():
                rows.append(i)
                cols.append(self.vocab.setdefault(t, len(self.vocab)))
                vals.append(n)
        tf = sp.csr_matrix((vals, (rows, cols)), shape=(len(docs), len(self.vocab)), dtype=np.float32)
        df = np.bincount(tf.indices, minlength=len(self.vocab))
        self.idf = np.log(1 + (len(docs) - df + 0.5) / (df + 0.5)).astype(np.float32)
        norm = k1 * (1 - b + b * lens / max(lens.mean(), 1))
        tf = tf.tocoo()
        w = tf.data * (k1 + 1) / (tf.data + norm[tf.row])
        self.W = sp.csc_matrix((w, (tf.row, tf.col)), shape=tf.shape, dtype=np.float32)

    def scores(self, q: str) -> np.ndarray:
        ids = [self.vocab[t] for t in set(TOKEN.findall(q.lower())) if t in self.vocab]
        if not ids:
            return np.zeros(self.W.shape[0], np.float32)
        return np.asarray(self.W[:, ids] @ self.idf[ids]).ravel()
