"""Search, answer grouping and trend counting over the embedded KCC corpus.

Model calls: one Param 2 embedding per new query (MC-3), skipped when the query vector
is already cached. Everything else here is plain numpy.
"""

from __future__ import annotations

import json
import threading
from pathlib import Path

import re

import numpy as np
import pandas as pd

from app import param2
from app.lang import STATE_LANG, query_language
from app.safety import flags

DATA, VEC, CACHE = Path("data"), Path("vectors"), Path("cache")
TOP_K = 40
# Param 2 similarities sit in a narrow band (random pairs ~0.6, close matches ~0.75-0.85), so
# cut-offs are relative to the best match. Tuned by hand on the example questions.
GROUP_TAU = 0.87  # two matched calls closer than this give "the same advice"
GROUP_WINDOW = 0.06  # only matches within this of the best match are grouped
MIN_SIM = 0.65  # best match below this: "no close match"
TREND_WINDOW, TREND_FLOOR = 0.05, 0.68  # radar: calls within 0.05 of the best match (and above 0.68)


# Answers that only say advice was given ("puri jankari di gayi", "information given"), with no advice in them.
EMPTY_ANSWER = re.compile(
    r"^\W*((puri|poori|sampurn|sari)\s+)?(jaa?nkari|jankaari|information|details?|suggestion)\s+(de|di|diya|given|provided|was given)"
    r"|jaa?nkari\s+(de\s+)?di\s+gayi|information (was )?(given|provided) to (the )?farmer|^\W*(farmer|kisan)\s+(was\s+)?(satisfied|informed)",
    re.I,
)

DEVANAGARI = {"Hindi", "Marathi", "Konkani"}


def same_lang(a: str, b: str) -> bool:
    """Hindi and Marathi share a script, so a query's script can't tell them apart."""
    return a == b or (a in DEVANAGARI and b in DEVANAGARI)


class QueryCache:
    """Query text -> vector. Lets the demo run with the API key unset."""

    def __init__(self, path: Path = CACHE / "queries.npz"):
        self.path = path
        self.lock = threading.Lock()
        self.vecs: dict[str, np.ndarray] = {}
        if path.exists():
            z = np.load(path, allow_pickle=False)
            texts = json.loads(str(z["texts"]))
            self.vecs = {t: z["vecs"][i].astype(np.float32) for i, t in enumerate(texts)}

    @staticmethod
    def key(text: str) -> str:
        return " ".join(text.strip().split())

    def get(self, text: str) -> tuple[np.ndarray | None, bool]:
        k = self.key(text)
        if k in self.vecs:
            return self.vecs[k], True
        if not param2.available():
            return None, False
        v = param2.embed([k], query=True)[0]
        with self.lock:
            self.vecs[k] = v
        return v, False

    def warm(self, texts: list[str], batch: int = 64) -> None:
        todo = list(dict.fromkeys(self.key(t) for t in texts if self.key(t) not in self.vecs))
        for i in range(0, len(todo), batch):
            vs = param2.embed(todo[i : i + batch], query=True)
            self.vecs.update(zip(todo[i : i + batch], vs))

    def save(self) -> None:
        self.path.parent.mkdir(exist_ok=True)
        texts = list(self.vecs)
        np.savez_compressed(
            self.path, texts=json.dumps(texts, ensure_ascii=False),
            vecs=np.stack([self.vecs[t] for t in texts]).astype(np.float16),
        )


class Engine:
    def __init__(self) -> None:
        built = (DATA / "index.parquet").exists() and (VEC / "corpus.npy").exists()
        corpus = pd.read_parquet(DATA / ("index.parquet" if built else "corpus.parquet"))
        shards = sorted((p for p in VEC.glob("shard_[0-9]*.npy") if ".tmp" not in p.name), key=lambda p: int(p.stem.split("_")[1]))
        if (VEC / "corpus.npy").exists():
            vecs = np.load(VEC / "corpus.npy")
        else:
            # Use the contiguous shards that exist (the index can serve while embedding finishes).
            parts, i = [], 0
            for p in shards:
                if int(p.stem.split("_")[1]) != i:
                    break
                parts.append(np.load(p))
                i += 1
            vecs = np.concatenate(parts) if parts else np.zeros((0, 2048), np.float16)
        self.vecs = vecs.astype(np.float32)
        self.df = corpus.iloc[: len(self.vecs)].reset_index(drop=True)
        self.cache = QueryCache()
        a = self.df["answer"]
        empty = a.str.contains(EMPTY_ANSWER) & ~a.str.contains(r"\d") & (a.str.len() < 120)
        self.valid = ~empty.to_numpy()
        # Rows per state and per year in the index, to turn match counts into rates.
        self.state_rows = self.df["state"].value_counts()
        self.year_rows = self.df["year"].value_counts()

    # ---- Ask --------------------------------------------------------------------------------
    def ask(self, text: str, state: str = "", want_lang: str = "", crop: str = "") -> dict:
        qv, cached = self.cache.get(text)
        if qv is None:
            return {"error": "offline", "message": "This question isn't cached and the model API is unavailable."}
        sims = self.vecs @ qv
        mask = self.valid.copy()
        if state:
            mask &= (self.df["state"] == state).to_numpy()
        if crop:
            mask &= self.df["crop"].str.contains(crop, case=False, na=False).to_numpy()
        sims_f = np.where(mask, sims, -1)
        idx = np.argpartition(-sims_f, min(TOP_K, len(sims_f) - 1))[:TOP_K]
        idx = idx[np.argsort(-sims_f[idx])]
        idx = idx[sims_f[idx] > -1]

        qlang = query_language(text)
        target = want_lang or (STATE_LANG.get(state) if qlang == "English" and state else qlang)
        model_calls = 0 if cached else 1
        if len(idx) == 0 or sims_f[idx[0]] < MIN_SIM:
            return {"query_lang": qlang, "target_lang": target, "groups": [], "matches": [],
                    "no_match": True, "model_calls": model_calls, "trend": self._trend(sims)}

        close = idx[sims_f[idx] >= sims_f[idx[0]] - GROUP_WINDOW]
        groups = self._group(close, sims_f, target)
        matches = [self._row(i, sims_f[i]) for i in idx[:12]]
        return {"query_lang": qlang, "target_lang": target, "groups": groups[:3], "matches": matches,
                "no_match": False, "model_calls": model_calls, "trend": self._trend(sims)}

    def _group(self, idx: np.ndarray, sims: np.ndarray, target: str) -> list[dict]:
        V = self.vecs[idx]
        S = V @ V.T
        unassigned = list(range(len(idx)))
        groups = []
        while unassigned:
            seed = unassigned[0]  # highest-similarity remaining match
            members = [j for j in unassigned if S[seed, j] >= GROUP_TAU]
            unassigned = [j for j in unassigned if j not in members]
            groups.append(members)

        out = []
        for members in groups:
            rows = self.df.iloc[idx[members]]
            weight = int(rows["dupes"].sum())
            # Representative: the most central answer, preferring the user's language and no banned pesticide.
            centrality = S[np.ix_(members, members)].mean(axis=1)
            lang_bonus = np.array([same_lang(lang, target) for lang in rows["lang"]]) * 0.5
            safe_bonus = np.array([0.0 if flags(a) else 0.3 for a in rows["answer"]])
            best = members[int(np.argmax(centrality + lang_bonus + safe_bonus))]
            rep = self._row(idx[best], sims[idx[best]])
            years = rows["year"]
            out.append({
                "answer": rep, "count": weight, "matches": len(members),
                "years": [int(years.min()), int(years.max())],
                "states": rows["state"].value_counts().head(3).index.tolist(),
                "languages": rows["lang"].value_counts().to_dict(),
                "in_target_lang": any(same_lang(lang, target) for lang in rows["lang"]),
                # Relevance first, then agreement: a group 0.02 below the best match counts ~half as much.
                "score": float(np.log1p(weight) * np.exp(35 * (sims[idx[members]].max() - sims[idx[0]]))),
            })
        out.sort(key=lambda g: -g["score"])
        return out

    def _row(self, i: int, sim: float) -> dict:
        r = self.df.iloc[int(i)]
        return {"question": r["question"], "answer": r["answer"], "lang": r["lang"], "state": r["state"],
                "district": r["district"], "crop": r["crop"], "type": r["qtype"], "year": int(r["year"]),
                "month": int(r["month"]), "agree": int(r["dupes"]), "similarity": round(float(sim), 3),
                "safety": flags(r["answer"])}

    # ---- Radar ------------------------------------------------------------------------------
    def _trend(self, sims: np.ndarray) -> dict:
        sims = np.where(self.valid, sims, -1)
        hit = sims >= max(float(sims.max()) - TREND_WINDOW, TREND_FLOOR)
        n = int(hit.sum())
        if n == 0:
            return {"matches": 0, "by_state": [], "by_year": []}
        h = self.df.loc[hit]
        by_state = h["state"].value_counts()
        by_year = h["year"].value_counts().sort_index()
        states = [{"state": s, "calls": int(c), "per_10k": round(1e4 * c / self.state_rows[s], 1)}
                  for s, c in by_state.items() if self.state_rows[s] >= 200]
        states.sort(key=lambda x: -x["per_10k"])
        years = [{"year": int(y), "calls": int(c), "per_10k": round(1e4 * c / self.year_rows[y], 1)}
                 for y, c in by_year.items() if self.year_rows[y] >= 200]
        # Spike flag: a year whose rate is > 2 standard deviations above the mean of the other years.
        rates = np.array([y["per_10k"] for y in years])
        for k, y in enumerate(years):
            others = np.delete(rates, k)
            if len(others) >= 3 and others.std() > 0:
                y["z"] = round(float((rates[k] - others.mean()) / others.std()), 1)
                y["spike"] = y["z"] >= 2 and y["calls"] >= 5
        return {"matches": n, "by_state": states[:12], "by_year": years}

    def radar(self, text: str) -> dict:
        qv, cached = self.cache.get(text)
        if qv is None:
            return {"error": "offline", "message": "This problem isn't cached and the model API is unavailable."}
        sims = np.where(self.valid, self.vecs @ qv, -1)
        t = self._trend(sims)
        top = np.argsort(-sims)[:8]
        t["examples"] = [self._row(i, sims[i]) for i in top]
        t["model_calls"] = 0 if cached else 1
        return t
