# Model calls

[← README](../README.md) · [Evaluation](EVALUATION.md)

This file lists every call KisanSaar makes to a model. The README table is its summary.

**The only model: Param 2 Embedding (BharatGen), used only to turn text into vectors.** Every call goes through one function, `embed()` in [`src/app/param2.py`](../src/app/param2.py), which posts to the event's OpenAI-compatible endpoint (`/v1/embeddings`, model `param2-embedding`). `grep -rn "embed(" src evaluation` finds every caller.

| ID | Input | When | Calls | Code location |
|---|---|---|---|---|
| MC-1 | Each corpus call, embedded as "question + first 600 characters of the answer" | Offline index build | 91,231 texts, batches of 128 | `src/pipeline/embed_corpus.py` → `do_shard` |
| MC-2 | Example questions, radar examples, E2 test questions, E1 held-out queries | Offline cache warm-up and evaluation | 1 text per query, batches of 64 | `src/app/search.py` → `QueryCache.warm`, called from `src/pipeline/finalize.py` and `evaluation/run_eval.py` |
| MC-3 | The user's text: Ask question, advisor question, radar problem | Per request | **1**, or **0** when the text is already in the cache | `src/app/search.py` → `QueryCache.get` |

**Two backends, one model.** `embed()` runs Param 2 either through BharatGen's event API (`PARAM2_BACKEND=api`, used to build the index) or from the open weights `bharatgenai/Param2-Embedding-1.4B` with transformers on the local machine (`PARAM2_BACKEND=local`, default when no API key is set). Same model, same inputs, same vectors: on 50 indexed calls and 50 cached questions the local vectors have cosine 1.000 with the API's, and 99% of top-10 search results are identical (`evaluation/check_local.py` → `evaluation/local_check.json`). After the event, every new question is embedded locally (MC-3), as are the extra precomputed questions of the hosted demo (MC-2).

Queries (MC-2, MC-3) are prefixed with the model card's instruction, `Instruct: Retrieve text based on user query.\nQuery: `. Documents (MC-1) are embedded as-is. Vectors are 2048-dimensional and L2-normalised, and stored as float16.

**0 model calls:** answer grouping (cosine between stored vectors), script and language detection (Unicode ranges), the safety flag (substring match against a CSV), state and crop filters, radar counts and spike flags (z-scores), "What did experts advise for this?" from the radar (reuses the same cached vector), the BM25 baseline (evaluation only), and, in the hosted static demo only, looking up a precomputed answer (FNV-1a hash of the question) and suggesting the closest precomputed questions by character-trigram overlap (`nearest()` in `web/src/lib/api.ts`). The hosted demo makes no model calls at all: its answers were computed through MC-3's code path with vectors from MC-2.

**Not used anywhere in the product:** LLMs or text generation, translation, speech-to-text or text-to-speech (including the browser Web Speech API), OCR, re-rankers, other embedding models, language-ID or transliteration models.

## API facts (measured on 17 Dec)

| Fact | Value |
|---|---|
| Endpoint | OpenAI-compatible `POST /v1/embeddings`, model `param2-embedding` |
| Output dimension | 2048 |
| Batch size used | 128 texts per request (accepted without error) |
| Latency | ~3–4 s for one short query; ~7–14 s for a batch of 128 |
| Throughput | ~50 texts/s with 8 parallel requests |
