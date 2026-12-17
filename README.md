# KisanSaar · किसानसार

**Ask a farming question in any Indian language and get the advice most Kisan Call Centre experts gave, in your language. Officials can see where and when a pest or disease is showing up.**

**Live demo:** [kisan-saar.vercel.app](https://kisan-saar.vercel.app) (mirror: [aryankalra404.github.io/kisan-saar](https://aryankalra404.github.io/kisan-saar/)) · **Only AI model:** Param 2 Embedding (BharatGen) · **Slides:** [docs/KisanSaar-deck.pdf](docs/KisanSaar-deck.pdf) · **Languages tested:** Hindi, Punjabi, Marathi, Gujarati, Tamil, Telugu, Bengali, romanised Hindi, English

![KisanSaar home page: India's farmer helpline, searchable in every language, with real farmer questions in Punjabi, Marathi, Gujarati, Tamil and Hindi](docs/screenshot-home.png)

> **About the hosted demo.** The event API key is private and stops working after the event, so the hosted demo is a static site that serves answers precomputed with the same engine for **2,153 questions in 9 languages** (the examples plus 1,961 of the most frequent real KCC questions, picked to cover different crops and problems; the extra ones were embedded with Param 2 run locally from its open weights), and suggests the closest ones when you type something new. Every result is exactly what the live app returns. To ask *any* question, run it yourself ([Run it](#run-it)): no API key needed, since KisanSaar can run Param 2 from its open weights. Same interface, one Param 2 call per question. Shareable links work too, e.g. [a Marathi question](https://kisan-saar.vercel.app/?q=%E0%A4%95%E0%A4%BE%E0%A4%AA%E0%A4%B8%E0%A4%BE%E0%A4%B5%E0%A4%B0%20%E0%A4%97%E0%A5%81%E0%A4%B2%E0%A4%BE%E0%A4%AC%E0%A5%80%20%E0%A4%AC%E0%A5%8B%E0%A4%82%E0%A4%A1%E0%A4%85%E0%A4%B3%E0%A5%80%20%E0%A4%A8%E0%A4%BF%E0%A4%AF%E0%A4%82%E0%A4%A4%E0%A5%8D%E0%A4%B0%E0%A4%A3).

## Two-minute tour for judges

Each link opens the hosted demo on a real result:

1. **Cross-lingual answer:** [Marathi question → the advice 60 past KCC answers agree on, in Marathi](https://kisan-saar.vercel.app/?q=%E0%A4%95%E0%A4%BE%E0%A4%AA%E0%A4%B8%E0%A4%BE%E0%A4%B5%E0%A4%B0%20%E0%A4%97%E0%A5%81%E0%A4%B2%E0%A4%BE%E0%A4%AC%E0%A5%80%20%E0%A4%AC%E0%A5%8B%E0%A4%82%E0%A4%A1%E0%A4%85%E0%A4%B3%E0%A5%80%20%E0%A4%A8%E0%A4%BF%E0%A4%AF%E0%A4%82%E0%A4%A4%E0%A5%8D%E0%A4%B0%E0%A4%A3). Open "Why these answers?" to see the English-logged calls Param 2 matched, with scores.
2. **Problem radar:** [fall armyworm, typed in Hindi](https://kisan-saar.vercel.app/?tab=radar&q=%E0%A4%AE%E0%A4%95%E0%A5%8D%E0%A4%95%E0%A5%87%20%E0%A4%AE%E0%A5%87%E0%A4%82%20%E0%A4%AB%E0%A5%89%E0%A4%B2%20%E0%A4%86%E0%A4%B0%E0%A5%8D%E0%A4%AE%E0%A5%80%E0%A4%B5%E0%A4%B0%E0%A5%8D%E0%A4%AE): India map and yearly calls. The pest reached India in 2018 and first appears in the calls in 2019.
3. **Advisor mode:** open the 🎧 tab, pick Punjab or Gujarat and click an example: an English question returns the consensus answer in Punjabi or Gujarati.
4. **Results:** scroll to "Measured, not claimed" on the page, or read [Results](#results) below: Param 2 beats keyword search on all three tests, and we list where it fails.
5. **Model calls:** [one function, three call sites, all listed](#model-calls).

## The problem

Since 2004, India's **Kisan Call Centre (KCC)** helpline (1800-180-1551) has answered millions of farmer calls. Every call is logged with the question, typed in English by the operator, and the expert's answer, **often written in the farmer's own language**: Hindi, Marathi, Tamil, Gujarati, Punjabi, Telugu, Bengali and more.

That log is a huge bank of expert answers and a record of which problems hit which places and when. But nobody can search it: a farmer asks in Punjabi, the matching question is logged in English, and the best answer may be in Hindi. Keyword search can't cross that gap. Param 2 Embedding can, because it compares meaning, not words.

## What it does

| | For whom | What happens |
|---|---|---|
| **Ask** | Farmers | Type a question in any language or script, including Hindi in English letters. KisanSaar finds the closest past KCC calls, groups the expert answers that say the same thing, and shows **the advice most of them gave**, in your language where one exists, with how many past answers agree. |
| **Advisor mode** | KCC advisors | Type the farmer's question in English and pick their state. Get the consensus answer in that state's language, ready to copy. This is how KCC advisors already work. |
| **Problem radar** | Agriculture officials, KVKs | Describe a pest or disease in any language. See **a map of India** and a year chart of where and when farmers called about it, as a share of each state's and year's calls, with unusual years flagged. One click shows what experts advised for it. |

![Problem radar for fall armyworm, typed in Hindi: first asked about in 2019, calls by year and by state](docs/screenshot-radar.png)

![A Marathi question about pink bollworm answered in Marathi, with the evidence panel: 88% of matched answers agree, languages and years of the matched calls](docs/screenshot-ask.png)

Every answer also has:
- **Safety flag:** answers that name a pesticide India has **banned or restricted** (for example Phorate, Endosulfan, Monocrotophos on vegetables) get a red warning, and a clean answer is preferred as the representative. Old KCC advice predates some bans, so this matters.
- **Glass box:** "Why these answers?" shows the matched past questions, their similarity scores, language, state and year, and how many model calls the search used.
- **Evidence panel:** how strongly past experts agree (e.g. "60 of 68 matched answers give the top advice"), the languages and years of the matched calls, and the best match score.
- **Share:** copy the answer, copy a link to it, or share it on WhatsApp, which is how advice actually travels between farmers.

The site also has an **Explore the data** dashboard over all 4.6 lakh cleaned calls: a map of where calls come from, calls per year, top crops, problem types, answer languages, and a crop season calendar showing which months farmers call about each crop. All of it is counting (`src/pipeline/stats.py`), no model.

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
3. **Ask.** Embed the user's text (1 call), take the 40 most similar calls, keep those within 0.06 of the best match, and group them greedily (cosine ≥ 0.87 between calls means "the same advice"). Groups are ranked by closeness to the question first, then by how many past answers agree. Calls whose answer carries no advice are skipped: 4,255 non-answers, boilerplate and unreadable rows, found by text rules (see [Results](#results)). The representative of a group is its most central answer, preferring the user's language and answers without a banned pesticide.
4. **Language.** The script of the question is detected from Unicode ranges (a rule, not a model). Hindi and Marathi share Devanagari, so either counts. In advisor mode, the state picks the language (Punjab → Punjabi, Gujarat → Gujarati, …).
5. **Radar.** Count the calls within 0.05 similarity of the best match, by state and by year, divided by the number of indexed calls from that state or year. Show the first year the problem was asked about, and flag a year more than 2 standard deviations above the others (with at least 5 calls). Param 2 similarities sit in a narrow band (random pairs ≈ 0.6, close matches ≈ 0.75–0.85), so all cut-offs are relative to the best match.
6. **No API needed.** Question vectors are cached in `cache/queries.npz`, and new questions can be embedded with Param 2's open weights on your own machine, so KisanSaar keeps working after the event API closes.

Everything after the embedding is plain code: numpy cosine similarity, greedy grouping, counting, z-scores and Unicode ranges.

**Stack.** Python (FastAPI, NumPy, pandas) for the engine and API; **Next.js + TypeScript + Tailwind** for the web app, exported as a static site. The same frontend runs two ways: served by the Python server it calls `/api/*` and answers anything live; deployed on Vercel or GitHub Pages it reads the precomputed answers in `web/public/data/` (looked up by an FNV-1a hash of the question, identical in Python and TypeScript). The India map is drawn from DataMeet state boundaries, projected to SVG paths once at build time.

## Model calls

**Param 2 Embedding is the only AI model, and it only turns text into vectors.** Every call goes through one function, `embed()` in [`src/app/param2.py`](src/app/param2.py), which runs the same model one of two ways: BharatGen's event API, or the open weights on your own machine (`PARAM2_BACKEND=local`). Both give the same vectors. Full registry: [docs/MODEL_CALLS.md](docs/MODEL_CALLS.md).

| ID | What is embedded | When | Calls | Code |
|---|---|---|---|---|
| MC-1 | Each corpus call (question + answer) | Offline index build | 91,231 texts, batches of 128 | `src/pipeline/embed_corpus.py` |
| MC-2 | Example and evaluation queries (cache warm-up) | Offline | 1 per query, batched | `src/pipeline/finalize.py`, `evaluation/run_eval.py` |
| MC-3 | The user's question (Ask, advisor mode, radar) | Per request | **1**, or **0** if the question is cached | `src/app/search.py` → `QueryCache.get` |

**0 model calls:** answer grouping, language detection, safety flag, filters, radar counts and spike flags, "what did experts advise" from the radar (it reuses the same cached vector), the BM25 baseline, and the hosted demo's lookup of precomputed answers and "closest questions" suggestions (character-trigram overlap in the browser). The hosted demo itself calls no model: its answers were computed in advance with Param 2 (MC-2 + MC-3).

**Not used anywhere:** LLMs or text generation, translation, speech-to-text or text-to-speech, OCR, re-rankers, other embedding models, language-ID or transliteration models. KisanSaar never writes new text: every answer shown is a real KCC answer, word for word.

## Results

All numbers come from [`evaluation/run_eval.py`](evaluation/run_eval.py) on the full 91,231-call index, against **BM25 keyword search** over the same texts.

| Test | What it asks | BM25 Hit@5 | **Param 2 Hit@5** | BM25 MRR@10 | **Param 2 MRR@10** |
|---|---|---|---|---|---|
| **E1a** · 1,640 held-out calls | English question → right crop and problem type | 0.646 | **0.740** | 0.515 | **0.623** |
| **E1b** · 1,428 held-out calls | Farmer-language answer as the query (cross-lingual) | 0.419 | **0.476** | 0.307 | **0.358** |
| **E2** · 54 hand-written questions, 9 languages | Crop **and** problem both in the top 5 | 0.537 | **0.593** | 0.423 | **0.464** |

**How often the answer shown is right (E3).** The tests above check whether the right crop and problem were found. E3 checks what a farmer actually reads: for each of the 54 hand-written questions we read the top answer KisanSaar shows and graded it **correct** (right crop and problem, usable advice), **partly right** (right area but incomplete or not specific) or **wrong**. Result: **29 correct (54%), 12 partly right (22%), 13 wrong (24%)**, so about **3 in 4 answers are useful**. By language, correct / partly right / wrong: Hindi 6/0/0 · English 5/1/0 · Tamil 4/1/1 · Gujarati 3/2/1 · Punjabi 3/1/2 · Marathi 2/3/1 · Bengali 2/2/2 · Telugu 2/1/3 · romanised Hindi 2/1/3. Every grade and its reason: [evaluation/answer_grades.csv](evaluation/answer_grades.csv). Grading was done by reading each answer against standard crop-protection advice (drafted with an AI coding assistant; no model is used in the product), so it is a judgement, not ground truth: check any row yourself.

**Cleaning the index without a model.** Some calls kept matching unrelated questions. We counted how often each call lands in the top 10 across 5,599 questions; the worst "hubs" were non-answers ("Given necessary information", 76 times) and a Gujarati "thank you for calling" line copied onto 767 calls. Text rules in [`src/app/search.py`](src/app/search.py) (`answer_is_empty`) now hide 4,255 such calls (4.7%): non-answers, answers that only repeat the question, text lost to "?????" in the source data, and boilerplate copied across 10+ crops. Hit@5 and MRR above are unchanged by this, so it removes junk without losing matches.

**Cross-lingual, by language (E1b, Hit@5):** Marathi **0.52** vs 0.35 · Hindi **0.53** vs 0.41 · Punjabi **0.54** vs 0.43 · Gujarati **0.40** vs 0.33 · Tamil **0.61** vs 0.57 · Telugu 0.46 vs **0.50** · Bengali 0.31 vs **0.35** (Param 2 vs BM25).

**Hand-written questions, by language (E2, Hit@5):** Hindi **1.00** (BM25 0.50) · Gujarati **0.83** (0.67) · Punjabi **0.83** (0.67) · English 0.83 (0.83) · Marathi 0.67 (0.67) · Tamil 0.67 (**0.83**) · Bengali **0.33** (0.17) · Telugu 0.17 (**0.33**) · romanised Hindi 0.00 (**0.17**).

**System (E4):** 1 model call per new question, 0 when cached. Ask takes about **20 ms** (p50) after the query vector is known. The Param 2 call itself took ~4.8 s through the event API, and 0.3–0.6 s running the open weights on a laptop CPU (after a one-time ~10 s model load). Vectors: 2048 dimensions.

**Tried and rejected: hybrid Param 2 + BM25.** Adding a small BM25 score to the Param 2 similarity moved E1a Hit@5 from 0.740 to 0.742 (weight 0.05, MRR went down) and E1b from 0.476 to 0.491 (weight 0.1). Too small to justify a second index and a 73-second BM25 build, so KisanSaar ranks by Param 2 alone. BM25 stays as the baseline ([`src/app/bm25.py`](src/app/bm25.py)).

**Radar sanity check (E6):** fall armyworm, which reached India in 2018, first shows up in the calls in **2019** (asked in Hindi or English) and rises every year after. PM-KISAN, launched in February 2019, first shows up in **2019**. The radar dates real events correctly, but at this sample size its "unusual year" flags are noisy.

**What this means.** Param 2 is clearly better than keywords where it matters most: a farmer writing in Hindi, Marathi, Punjabi or Gujarati finds advice logged under an English question that shares no words with theirs (e.g. Marathi *कापसावर गुलाबी बोंडअळी* → "Pink boll worm in cotton", 60 agreeing answers, in Marathi). BM25 can only match when the answer happens to repeat the farmer's words.

**Where it fails (E5), from [e2_outputs.csv](evaluation/e2_outputs.csv):**
- **Romanised Hindi** ("dhan me tana chedak keet ka upay") matches other romanised calls by sound-alike words (*dhan* → "Dhan bhandaran", rice storage) instead of by meaning. Param 2 handles Hindi in Devanagari far better than Hindi in English letters.
- **Telugu and Bengali** are weaker than keywords. Pest names like *తామర పురుగు* (thrips) or *মাজরা পোকা* (stem borer) were matched to generic "pest attack" calls. Few Telugu and Bengali answers exist in KCC to anchor them.
- **Similar-looking problems:** Gujarati *સફેદ ઘૈણ* (white grub) matched "white fly", since both start with "white". Punjabi "wheat leaves turning yellow" matched yellowing in paddy and beans.
- **Strict labels under-count:** the Bengali potato late-blight question returns the right Bengali answer about late blight, but the logged question says only "disease in potato", so E2 scores it as a miss.

Full tables and the script that produced them: [evaluation/RESULTS.md](evaluation/RESULTS.md) · per-question outputs: [evaluation/e2_outputs.csv](evaluation/e2_outputs.csv) · method: [docs/EVALUATION.md](docs/EVALUATION.md).

## Languages tested

Hindi, Punjabi, Marathi, Gujarati, Tamil, Telugu, Bengali, romanised Hindi (Hinglish) and English, through both the held-out KCC answers (E1b, 7 languages) and 54 hand-written questions (E2, all 9). Strongest: Hindi, Marathi, Punjabi, Gujarati, Tamil. Weakest: Telugu, Bengali, romanised Hindi (see E5 above). The index also has answers in Kannada, Odia and Konkani, but too few to test.

## Run it

### Quick start: any question, no API key (about 10 minutes)

KisanSaar runs Param 2 from its open weights ([`bharatgenai/Param2-Embedding-1.4B`](https://huggingface.co/bharatgenai/Param2-Embedding-1.4B), Apache-2.0), so it keeps working after the event API closes. Locally computed vectors match the API's (cosine 1.000 on 50 calls and 50 questions, 99% identical top-10 results: [`evaluation/local_check.json`](evaluation/local_check.json)). Needs Python 3.11+, Node 20+, about 4 GB of disk and 8 GB of RAM, and a free Hugging Face login with the model's terms accepted (it is gated).

```bash
git clone https://github.com/aryankalra404/kisan-saar && cd kisan-saar
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-local.txt
hf auth login                      # then accept the terms on the model page
export PYTHONPATH=src PARAM2_BACKEND=local
python -m pipeline.fetch_index     # the prebuilt index: 91,231 calls + their Param 2 vectors (415 MB)
(cd web && npm ci && npm run build)
uvicorn app.main:app --port 7860   # open http://localhost:7860 and ask anything
```

The first question loads the model (about 10 s); after that each new question takes about 0.3–0.6 s on a laptop CPU.

### Full rebuild with the event API

Rebuilds everything from the raw data. Embedding 91k calls needs the API (or a GPU); on a laptop CPU it would take more than a day.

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

# 2. App: build the web frontend once (Node 20+), then start the server
(cd web && npm ci && npm run build)
uvicorn app.main:app --port 7860  # open http://localhost:7860 (any question, live)
python -m evaluation.check_local  # optional: compare local Param 2 vectors with the API's

# Optional: refresh the hosted demo's precomputed answers, then deploy web/ (e.g. `npx vercel --prod`)
python -m pipeline.export_static  # writes web/public/data/

# 3. Evaluation
python -m evaluation.run_eval     # writes evaluation/RESULTS.md
```

Or with Docker, after step 1: `docker build -t kisan-saar . && docker run -p 7860:7860 --env-file .env kisan-saar` (the image builds the frontend too).

## Repo

```
src/app/        search engine, Param 2 client, safety flag, language rules, BM25 baseline, API server
src/pipeline/   clean -> build_corpus -> embed_corpus -> finalize -> export_static
web/            Next.js + Tailwind frontend; web/public/data holds the hosted demo's precomputed answers and map
src/web/        example questions (and the original no-build single-page app, used if web/ isn't built)
evaluation/     test questions, evaluation script, results and per-question outputs
docs/           model-call registry and evaluation method
```

`data/`, `vectors/` and `cache/` are not committed: rebuild them with the pipeline, or download the prebuilt index with `python -m pipeline.fetch_index` (GitHub release `index-v1`).

## Limitations

- KCC advice is historical and general, and some of it is outdated. It doesn't replace the local KVK. The safety flag catches banned pesticides by name only, so unusual spellings can slip through.
- "N past answers agree" counts logged answers, not distinct experts.
- The index is a 91k-call sample, dense in regional languages. The radar shows patterns in that sample (2009–2023), not live data, and is thin for rare events.
- Hindi and Marathi share a script, so the app can't tell which one a short query is in.
- Some states (Odisha, Karnataka, Kerala) logged mostly English answers, so few answers exist in Odia, Kannada or Malayalam.
- The hosted demo answers only the 2,153 questions prepared in advance; anything else needs the app running (locally, no key needed).
- The answer grades (E3) are our own judgement of each answer against standard crop-protection advice, not an expert panel's.
- The E2 test questions were written by us with help from an AI assistant for some translations, and checked against the crop and problem they should match.

## Data and credits

- **Kisan Call Centre transcripts**, Ministry of Agriculture & Farmers Welfare, Government of India, published on [data.gov.in](https://data.gov.in) and AIKosh. We used the Hugging Face copy [`Omegaindebt/Kisan_Call_Centre_Transcripts`](https://huggingface.co/datasets/Omegaindebt/Kisan_Call_Centre_Transcripts) (1M rows, 2009–2024). Thanks to the uploader.
- **Banned and restricted pesticides:** Government of India orders listed by DPPQS / CIB&RC, [ppqs.gov.in](https://ppqs.gov.in).
- **[Param 2 Embedding](https://huggingface.co/bharatgenai/Param2-Embedding-1.4B)** by BharatGen.
- **India state boundaries:** [DataMeet](https://github.com/datameet/maps) (CC BY 4.0).
- Libraries: FastAPI, Uvicorn, NumPy, pandas, PyArrow, SciPy, httpx, python-dotenv, PyTorch, Hugging Face Transformers and Hub (local Param 2); Next.js, React, Tailwind CSS, d3-geo.
- Built with help from AI coding tools (Claude). The product itself runs no model other than Param 2 Embedding.

**Team:** Aryan Kalra, Aashman Biyani.

**Licence:** code MIT. The data stays under its own terms.
