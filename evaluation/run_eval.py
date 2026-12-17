"""KisanSaar evaluation: Param 2 Embedding vs BM25 keyword search.

E1a  English held-out question  -> index        (same language)
E1b  regional-language answer   -> index        (cross-lingual: the query is in Hindi, Tamil, ...)
E2   hand-written farmer questions in 9 languages / styles, judged by crop and problem keywords
E4   latency and model calls per request

A retrieved call counts as relevant (E1) when it has the same Crop and QueryType as the
held-out call. Held-out calls never enter the index. Writes evaluation/results.json and
evaluation/RESULTS.md.

    python -m evaluation.run_eval
"""

from __future__ import annotations

import json
import re
import time
from collections import Counter
from pathlib import Path

import numpy as np
import pandas as pd
import scipy.sparse as sp

from app.search import Engine

OUT = Path("evaluation")
K = 10
TOKEN = re.compile(r"\w+", re.U)


# ---- BM25 (keyword baseline; not a model) -------------------------------------------------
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
        norm = k1 * (1 - b + b * lens / lens.mean())
        tf = tf.tocoo()
        w = tf.data * (k1 + 1) / (tf.data + norm[tf.row])
        self.W = sp.csc_matrix((w, (tf.row, tf.col)), shape=tf.shape, dtype=np.float32)

    def scores(self, q: str) -> np.ndarray:
        ids = [self.vocab[t] for t in set(TOKEN.findall(q.lower())) if t in self.vocab]
        if not ids:
            return np.zeros(self.W.shape[0], np.float32)
        return np.asarray(self.W[:, ids] @ self.idf[ids]).ravel()


def topk(s: np.ndarray, k: int = K) -> np.ndarray:
    idx = np.argpartition(-s, k)[:k]
    return idx[np.argsort(-s[idx])]


def metrics(rel: list[list[bool]]) -> dict:
    r = np.array(rel)
    first = np.where(r.any(1), r.argmax(1) + 1, 0)
    return {
        "n": int(len(r)),
        "hit@1": round(float(r[:, 0].mean()), 3),
        "hit@5": round(float(r[:, :5].any(1).mean()), 3),
        "p@5": round(float(r[:, :5].mean()), 3),
        "mrr@10": round(float(np.where(first > 0, 1 / np.maximum(first, 1), 0).mean()), 3),
    }


def main() -> None:
    eng = Engine()
    df = eng.df
    print(f"index: {len(df):,} rows")
    bm = BM25(df["text"].tolist())
    hold = pd.read_parquet("data/holdout.parquet")
    bad = {"", "Others", "Other", "0"}
    hold = hold[~hold["crop"].isin(bad) & ~hold["qtype"].isin(bad)].reset_index(drop=True)
    crop, qtype = df["crop"].to_numpy(), df["qtype"].to_numpy()

    def relevant(idx, row):
        return [(crop[i] == row.crop) and (qtype[i] == row.qtype) for i in idx]

    # Query vectors (model call MC-4), batched.
    eng.cache.warm(hold["question"].tolist() + hold.loc[hold["lang"] != "English", "answer"].str[:600].tolist())
    eng.cache.save()

    res: dict = {"index_rows": len(df), "e1a": {}, "e1b": {}, "e1b_by_lang": {}}
    for setup, q_of, sub in [
        ("e1a", lambda r: r.question, hold),
        ("e1b", lambda r: r.answer[:600], hold[hold["lang"] != "English"]),
    ]:
        rel = {"bm25": [], "param2": []}
        by_lang: dict[str, dict[str, list]] = {}
        for row in sub.itertuples():
            q = q_of(row)
            v, _ = eng.cache.get(q)
            for name, s in (("bm25", bm.scores(q)), ("param2", eng.vecs @ v)):
                r = relevant(topk(s), row)
                rel[name].append(r)
                by_lang.setdefault(row.lang, {"bm25": [], "param2": []})[name].append(r)
        res[setup] = {m: metrics(rel[m]) for m in rel}
        if setup == "e1b":
            res["e1b_by_lang"] = {lang: {m: metrics(v[m]) for m in v} for lang, v in sorted(by_lang.items())}
        print(setup, res[setup])

    # E2: hand-written test questions.
    tests = json.loads((OUT / "test_questions.json").read_text(encoding="utf-8"))
    eng.cache.warm([t["q"] for t in tests])
    eng.cache.save()
    rows, by_style = [], {}
    for t in tests:
        v, _ = eng.cache.get(t["q"])
        out = {}
        for name, s in (("bm25", bm.scores(t["q"])), ("param2", eng.vecs @ v)):
            idx = topk(s, 5)
            text = (df["question"].iloc[idx] + " " + df["crop"].iloc[idx]).str.lower().tolist()
            ok = [any(c in x for c in t["crop"]) and any(p in x for p in t["problem"]) for x in text]
            out[name] = ok
            by_style.setdefault(t["style"], {"bm25": [], "param2": []})[name].append(ok)
        ans = eng.ask(t["q"])
        g = ans["groups"][0] if ans.get("groups") else None
        rows.append({
            "query": t["q"], "style": t["style"], "expected_crop": "/".join(t["crop"]), "expected_problem": "/".join(t["problem"]),
            "top_match_question": df["question"].iloc[topk(eng.vecs @ v, 1)[0]],
            "product_answer": g["answer"]["answer"] if g else "(no close match)",
            "answer_language": g["answer"]["lang"] if g else "", "answers_agreeing": g["count"] if g else 0,
            "param2_p@5": sum(out["param2"]) / 5, "bm25_p@5": sum(out["bm25"]) / 5,
        })
    res["e2"] = {m: metrics([r for s in by_style.values() for r in s[m]]) for m in ("bm25", "param2")}
    res["e2_by_style"] = {s: {m: metrics(v[m]) for m in v} for s, v in by_style.items()}
    pd.DataFrame(rows).to_csv(OUT / "e2_outputs.csv", index=False)
    print("e2", res["e2"])

    # E4: end-to-end latency of the Ask pipeline on cached queries (model time excluded) and live.
    lat = []
    for t in tests[:30]:
        s = time.perf_counter()
        eng.ask(t["q"])
        lat.append(time.perf_counter() - s)
    res["e4"] = {"ask_ms_p50_cached": round(1000 * float(np.median(lat))), "ask_ms_p95_cached": round(1000 * float(np.percentile(lat, 95))),
                 "model_calls_per_request": "1 (0 if cached)", "vector_dim": int(eng.vecs.shape[1])}
    s = time.perf_counter()
    eng.cache.vecs.pop("eval live latency probe: wheat rust control", None)
    eng.ask("eval live latency probe: wheat rust control")
    res["e4"]["ask_ms_live_one_call"] = round(1000 * (time.perf_counter() - s))
    print("e4", res["e4"])

    # E6: radar sanity check on two dated, real-world events.
    events = [
        ("Fall armyworm reached India in 2018 (first reported in Karnataka)", "मक्के में फॉल आर्मीवर्म", 2018),
        ("Fall armyworm, English query", "fall armyworm in maize", 2018),
        ("PM-KISAN scheme launched in February 2019", "पीएम किसान योजना की किस्त", 2019),
    ]
    eng.cache.warm([q for _, q, _ in events])
    eng.cache.save()
    res["e6"] = []
    for label, q, year in events:
        t = eng.radar(q)
        first = next((y["year"] for y in t["by_year"] if y["calls"] >= 2), None)
        res["e6"].append({"event": label, "query": q, "known_start": year, "first_year_in_calls": first,
                          "calls_by_year": {y["year"]: y["calls"] for y in t["by_year"]},
                          "flagged_years": [y["year"] for y in t["by_year"] if y.get("spike")]})
    print("e6", res["e6"])

    (OUT / "results.json").write_text(json.dumps(res, indent=2, ensure_ascii=False))
    write_md(res)


def write_md(r: dict) -> None:
    def tbl(d: dict, label: str) -> str:
        lines = [f"| {label} | Method | n | Hit@1 | Hit@5 | P@5 | MRR@10 |", "|---|---|---|---|---|---|---|"]
        for k, v in d.items():
            for m in ("bm25", "param2"):
                x = v[m]
                name = "**Param 2**" if m == "param2" else "BM25"
                lines.append(f"| {k} | {name} | {x['n']} | {x['hit@1']} | {x['hit@5']} | {x['p@5']} | {x['mrr@10']} |")
        return "\n".join(lines)

    md = [
        "# Evaluation results",
        "",
        f"Generated by `python -m evaluation.run_eval` over an index of {r['index_rows']:,} KCC calls. Do not edit by hand.",
        "",
        "## E1. Retrieval on held-out KCC calls (relevant = same crop and query type)",
        "",
        tbl({"E1a English question": r["e1a"], "E1b regional answer as query (cross-lingual)": r["e1b"]}, "Setup"),
        "",
        "### E1b by language",
        "",
        tbl(r["e1b_by_lang"], "Language"),
        "",
        "## E2. Hand-written farmer questions (relevant = crop and problem both named in the top 5)",
        "",
        tbl({"All": r["e2"], **r["e2_by_style"]}, "Style"),
        "",
        "Per-question outputs: [e2_outputs.csv](e2_outputs.csv).",
        "",
        "## E4. System",
        "",
        "| Metric | Value |",
        "|---|---|",
        *[f"| {k} | {v} |" for k, v in r["e4"].items()],
        "",
        "## E6. Radar sanity check (first year a problem appears in the calls, 2 or more calls)",
        "",
        "| Event | Query | Known start | First year in calls | Calls by year | Flagged years |",
        "|---|---|---|---|---|---|",
        *[f"| {e['event']} | {e['query']} | {e['known_start']} | {e['first_year_in_calls']} | "
          f"{', '.join(f'{y}: {c}' for y, c in e['calls_by_year'].items())} | {', '.join(map(str, e['flagged_years'])) or 'none'} |"
          for e in r["e6"]],
    ]
    (OUT / "RESULTS.md").write_text("\n".join(md) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
