# KisanSaar · किसानसार

**Ask a farming question in any Indian language and get the advice most Kisan Call Centre experts gave, in your language. Officials can see where and when a pest or disease is showing up.**

**Live demo:** [aryankalra404.github.io/kisan-saar](https://aryankalra404.github.io/kisan-saar/) · **Only AI model:** Param 2 Embedding (BharatGen) · **Languages tested:** Hindi, Punjabi, Marathi, Gujarati, Tamil, Telugu, Bengali, romanised Hindi, English

![A Marathi question about pink bollworm in cotton, answered in Marathi: 60 past KCC answers gave this advice](docs/screenshot-ask.png)

> **About the hosted demo.** The event API key is private and stops working after the event, so the hosted demo (GitHub Pages) serves answers precomputed with the same engine for 100+ questions in 9 languages, and suggests the closest one when you type something new. Every result is exactly what the live app returns. To ask *any* question, run the app locally with a Param 2 key ([Run it](#run-it)). Shareable links work too, e.g. [a Marathi question](https://aryankalra404.github.io/kisan-saar/?q=%E0%A4%95%E0%A4%BE%E0%A4%AA%E0%A4%B8%E0%A4%BE%E0%A4%B5%E0%A4%B0%20%E0%A4%97%E0%A5%81%E0%A4%B2%E0%A4%BE%E0%A4%AC%E0%A5%80%20%E0%A4%AC%E0%A5%8B%E0%A4%82%E0%A4%A1%E0%A4%85%E0%A4%B3%E0%A5%80%20%E0%A4%A8%E0%A4%BF%E0%A4%AF%E0%A4%82%E0%A4%A4%E0%A5%8D%E0%A4%B0%E0%A4%A3).

## The problem

Since 2004, India's **Kisan Call Centre (KCC)** helpline (1800-180-1551) has answered millions of farmer calls. Every call is logged with the question, typed in English by the operator, and the expert's answer, **often written in the farmer's own language**: Hindi, Marathi, Tamil, Gujarati, Punjabi, Telugu, Bengali and more.

That log is a huge bank of expert answers and a record of which problems hit which places and when. But nobody can search it: a farmer asks in Punjabi, the matching question is logged in English, and the best answer may be in Hindi. Keyword search can't cross that gap. Param 2 Embedding can, because it compares meaning, not words.

## What it does

| | For whom | What happens |
|---|---|---|
| **🌾 Ask** | Farmers | Type a question in any language or script, including Hindi in English letters. KisanSaar finds the closest past KCC calls, groups the expert answers that say the same thing, and shows **the advice most of them gave**, in your language where one exists, with how many past answers agree. |
| **🎧 Advisor mode** | KCC advisors | Type the farmer's question in English and pick their state. Get the consensus answer in that state's language, ready to copy. This is how KCC advisors already work. |
| **📡 Problem radar** | Agriculture officials, KVKs | Describe a pest or disease in any language. See which states and years farmers called about it, as a share of all calls, with unusual years flagged. One click shows what experts advised for it. |

![Problem radar for fall armyworm, typed in Hindi: first asked about in 2019, calls by year and by state](docs/screenshot-radar.png)

Every answer also has:
- **⚠️ Safety flag:** answers that name a pesticide India has **banned or restricted** (for example Phorate, Endosulfan, Monocrotophos on vegetables) get a red warning, and a clean answer is preferred as the representative. Old KCC advice predates some bans, so this matters.
- **🔍 Glass box:** "Why these answers?" shows the matched past questions, their similarity scores, language, state and year, and how many model calls the search used.

## How it works

```mermaid
flowchart LR
  K[1M KCC calls<br/>Hugging Face copy of<br/>the govt dataset] --> C[Rule-based clean<br/>drop junk + personal data<br/>dedupe] --> E[Param 2 embed<br/>question + answer] --> V[(91k vectors<br/>+ state, crop, year)]
  Q[User text,<br/>any language] --> QE[Param 2 embed<br/>1 call, cached]
  QE --> S[Ask: top 40 by cosine<br/>→ group answers<br/>→ pick language + safety]
  QE --> R[Radar: calls above θ<br/>by state and year<br/>÷ calls indexed → spikes]
  V --> S
  V --> R
```

1. **Clean (rules only).** From 1,000,000 calls, drop weather and market-price calls (~40%), empty or "contact the helpline" answers, and **any answer with personal data** (farmer names, Aadhaar, account or phone numbers, PM-KISAN status lookups). Normalise questions, dedupe identical question+answer pairs and keep the count as evidence of agreement. 328,968 unique calls remain.
2. **Index.** Keep every regional-language answer (Tamil, Gujarati, Marathi, Telugu, Punjabi, Bengali, …), 25,000 Hindi and 35,000 English ones: **91,231 calls**. Each is embedded once as "question + answer" with Param 2 (2048 dimensions).
3. **Ask.** Embed the user's text (1 call), take the 40 most similar calls, keep those within 0.06 of the best match, and group them greedily (cosine ≥ 0.87 between calls means "the same advice"). Groups are ranked by closeness to the question first, then by how many past answers agree. Answers that only say "information was given" are skipped. The representative of a group is its most central answer, preferring the user's language and answers without a banned pesticide.
4. **Language.** The script of the question is detected from Unicode ranges (a rule, not a model). Hindi and Marathi share Devanagari, so either counts. In advisor mode, the state picks the language (Punjab → Punjabi, Gujarat → Gujarati, …).
5. **Radar.** Count the calls within 0.05 similarity of the best match, by state and by year, divided by the number of indexed calls from that state or year. Show the first year the problem was asked about, and flag a year more than 2 standard deviations above the others (with at least 5 calls). Param 2 similarities sit in a narrow band (random pairs ≈ 0.6, close matches ≈ 0.75–0.85), so all cut-offs are relative to the best match.
6. **Offline.** Every example and test question vector is cached in `cache/queries.npz`, so the demo keeps working for those questions even without the API.

Everything after the embedding is plain code: numpy cosine similarity, greedy grouping, counting, z-scores and Unicode ranges.

## Model calls

**Param 2 Embedding is the only AI model, and it only turns text into vectors.** Every call goes through one function, `embed()` in [`src/app/param2.py`](src/app/param2.py). Full registry: [docs/MODEL_CALLS.md](docs/MODEL_CALLS.md).

| ID | What is embedded | When | Calls | Code |
|---|---|---|---|---|
| MC-1 | Each corpus call (question + answer) | Offline index build | 91,231 texts, batches of 128 | `src/pipeline/embed_corpus.py` |
| MC-2 | Example and evaluation queries (cache warm-up) | Offline | 1 per query, batched | `src/pipeline/finalize.py`, `evaluation/run_eval.py` |
| MC-3 | The user's question (Ask, advisor mode, radar) | Per request | **1**, or **0** if the question is cached | `src/app/search.py` → `QueryCache.get` |

**0 model calls:** answer grouping, language detection, safety flag, filters, radar counts and spike flags, "what did experts advise" from the radar (it reuses the same cached vector), and the BM25 baseline.

**Not used anywhere:** LLMs or text generation, translation, speech-to-text or text-to-speech, OCR, re-rankers, other embedding models, language-ID or transliteration models. KisanSaar never writes new text: every answer shown is a real KCC answer, word for word.

## Results

RESULTS_SUMMARY

Full tables and the script that produced them: [evaluation/RESULTS.md](evaluation/RESULTS.md) · per-question outputs: [evaluation/e2_outputs.csv](evaluation/e2_outputs.csv) · method: [docs/EVALUATION.md](docs/EVALUATION.md).

## Languages tested

Hindi, Punjabi, Marathi, Gujarati, Tamil, Telugu, Bengali, romanised Hindi (Hinglish) and English, through both the held-out KCC answers (E1b) and 54 hand-written questions (E2). The index also has answers in Kannada, Odia and Konkani, but too few to test.

## Run it

Needs Python 3.11+ and a Param 2 API key.

```bash
git clone https://github.com/aryankalra404/kisan-saar && cd kisan-saar
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # then put your key in PARAM2_API_KEY
export PYTHONPATH=src

# 1. Data: the KCC parquet from Hugging Face (122 MB)
mkdir -p data && curl -L -o data/kcc.parquet \
  https://huggingface.co/datasets/Omegaindebt/Kisan_Call_Centre_Transcripts/resolve/main/data/train-00000-of-00001.parquet
python -m pipeline.clean          # 1M rows -> 329k clean, unique calls
python -m pipeline.build_corpus   # pick the 91k-row index and 2,000 held-out rows
python -m pipeline.embed_corpus   # Param 2 embeddings (resumable)
python -m pipeline.finalize       # build the served index, cache example queries

# 2. App
uvicorn app.main:app --port 7860  # open http://localhost:7860 (any question, live)
python -m pipeline.export_static  # optional: rebuild the hosted static demo into site/

# 3. Evaluation
python -m evaluation.run_eval     # writes evaluation/RESULTS.md
```

Or with Docker, after step 1: `docker build -t kisan-saar . && docker run -p 7860:7860 --env-file .env kisan-saar`.

## Repo

```
src/app/        search engine, Param 2 client, safety flag, language rules, web server
src/pipeline/   clean -> build_corpus -> embed_corpus -> finalize
src/web/        the single-page app and its example questions
evaluation/     test questions, evaluation script, results and per-question outputs
docs/           model-call registry and evaluation method
```

`data/`, `vectors/` and `cache/` are regenerated by the pipeline and not committed.

## Limitations

- KCC advice is historical and general, and some of it is outdated. It doesn't replace the local KVK. The safety flag catches banned pesticides by name only, so unusual spellings can slip through.
- "N past answers agree" counts logged answers, not distinct experts.
- The index is a 91k-call sample, dense in regional languages. The radar shows patterns in that sample (2009–2023), not live data, and is thin for rare events.
- Hindi and Marathi share a script, so the app can't tell which one a short query is in.
- Some states (Odisha, Karnataka, Kerala) logged mostly English answers, so few answers exist in Odia, Kannada or Malayalam.
- The E2 test questions were written by us with help from an AI assistant for some translations, and checked against the crop and problem they should match.

## Data and credits

- **Kisan Call Centre transcripts**, Ministry of Agriculture & Farmers Welfare, Government of India, published on [data.gov.in](https://data.gov.in) and AIKosh. We used the Hugging Face copy [`Omegaindebt/Kisan_Call_Centre_Transcripts`](https://huggingface.co/datasets/Omegaindebt/Kisan_Call_Centre_Transcripts) (1M rows, 2009–2024). Thanks to the uploader.
- **Banned and restricted pesticides:** Government of India orders listed by DPPQS / CIB&RC, [ppqs.gov.in](https://ppqs.gov.in).
- **[Param 2 Embedding](https://huggingface.co/bharatgenai/Param2-Embedding-1.4B)** by BharatGen.
- Libraries: FastAPI, Uvicorn, NumPy, pandas, PyArrow, SciPy, httpx, python-dotenv.
- Built with help from AI coding tools (Claude). The product itself runs no model other than Param 2 Embedding.

**Team:** Aryan Kalra, Aashman Biyani.

**Licence:** code MIT. The data stays under its own terms.
