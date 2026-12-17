# KisanSaar: the plan

**KisanSaar turns India's farmer helpline into an answer engine for every language and an early-warning radar for crop and livestock outbreaks.** (*saar* = the essence)

> **Built.** What shipped, how to run it and the results are in [README.md](README.md). This plan is kept for the design reasoning.

This is the living plan. It holds the current best defaults, not fixed rules: if something better comes up, change it here. Hard rules are only the ones in [CLAUDE.md](CLAUDE.md). Summary: [README.md](README.md). Registries: [docs/MODEL_CALLS.md](docs/MODEL_CALLS.md), [docs/EVALUATION.md](docs/EVALUATION.md).

---

## 1. The idea

Since 2004, India's **Kisan Call Centre (KCC)** has answered tens of millions of farmer calls. Every call is logged with a short question (mostly English, typed by the operator) and the **expert's answer, very often written in the farmer's own language**. It is a huge, free, expert-written record of what farmers ask, where and when, and nobody can search it.

KisanSaar uses Param 2 Embedding three ways:

1. **Search:** a farmer asks in any language (*"ਕਣਕ ਦੇ ਪੱਤੇ ਪੀਲੇ ਪੈ ਰਹੇ ਹਨ"*, *"gehu me peela pan"*, *"कापसावर गुलाबी बोंडअळी"*). Param 2 finds the matching past calls, even though their questions are in English.
2. **Grouping:** the matching expert answers are grouped, and the app shows the advice most of them gave, in the farmer's language where one exists.
3. **Trend detection (Outbreak Radar):** describe a problem in any language, and the radar counts meaning-matched calls by region and month, then flags unusual spikes. For example, the 2022 lumpy skin disease wave in cattle shows up in the data.

**No LLM is needed, because the answers and the reports already exist.** KisanSaar finds, counts and shows them. It never writes new text.

## 2. Users

| User | Uses | How |
|---|---|---|
| **Farmers** | Ask | Ask in any language or script, romanised or code-mixed. Get the expert-consensus answer. |
| **KCC advisors** | Assist | KCC answers in 22 languages, 6 am–10 pm daily, across about 21 centres. Advisors type the farmer's question in English, then write the answer in the farmer's language. Advisor mode does that: English question + state → consensus answer in that state's language → copy. A real deployment path. |
| **Agriculture officials, KVKs, state agriculture departments** | Radar | Watch a pest or disease across states and months. Spot emerging issues early. Jump to what experts advised for it. |

## 3. Features (current priority)

**Two main pillars, equally important: Ask and Radar.**

### P0: Ask
1. **Ask box, any language.** Large text, mobile-first, clickable example questions in about 8 languages.
2. **Semantic search.** Embed the query with Param 2 (1 call) and find the top ~40 past KCC questions by cosine similarity.
3. **Expert-consensus card.** Group the top ~40 matches by the similarity of their *answers*. The biggest group is the consensus. Show its representative answer, *"N past KCC answers agree · 2019–2024 · MP, Rajasthan, UP"*, plus 1–2 alternative groups. Say "answers agree", not "experts agree", because KCC logs don't identify the expert.
4. **Your language first.** Detect the script with Unicode ranges (a rule, not a model), and prefer a consensus answer in that script. Otherwise show the original with a "written in Hindi" tag. Filters for state and crop.

### P0: Radar (problem watch)
5. **Describe a problem** in any language (*"lumps on cow's skin"* / *"गाय के शरीर पर गांठें"*). Embed it once.
6. **Count** calls whose question similarity is above a threshold θ, by state (or district) × month.
7. **Normalise** by that region-month's total KCC call volume, so changes in KCC's own volume don't look like outbreaks.
8. **Flag spikes** with a simple anomaly score: a z-score against the same months in earlier years, or a rolling baseline.
9. **UI:** an India choropleth map, a timeline, the top example calls as glass-box evidence, and a **"What did experts advise for this?"** link that opens Ask with the same text. That reuses the same query vector, so it costs 0 extra calls.

### P1: next
10. **Safety flag.** A rule-based match against the official banned and restricted pesticide list (CIB&RC), shown as a red warning. Don't lead with a flagged answer if the group has a clean one.
11. **Glass-box panel.** The matched questions, similarity scores, crop, state, year, and *"model calls for this search: 1"*.
12. **Advisor mode** (a toggle): English question + state → answer in that state's language → one-click copy. Similar recent calls from the district, where "recent" is relative to the newest data.
13. **Emerging-issues auto-discovery.** Per state, cluster the chosen month's call embeddings (0 model calls, since the corpus vectors are reused). Flag clusters whose share of calls jumped against the baseline, and label each with its most central real question (no LLM). The data ends in 2024, so this works as a month picker / replay, not as live news.
14. **Recency boost.** Lightly favour newer answers.

**Cut order if short on time:** recency → emerging issues → advisor mode. **Never cut search, problem watch, the evaluation or the README.**

**Left out on purpose** (all are AI models): speech-to-text, including the browser Web Speech API; text-to-speech; translation; OCR; re-rankers; language-ID libraries like `langdetect`, fastText and cld3. Say so in the README.

## 4. How it works

```
             offline (once)                                           online (per request)
KCC parquet (+ data.gov.in rows) ─► clean + dedupe ─► Param2 embed │  Ask:   text ─► embed (1 call) ─► top-40 ─► group answers
                                     questions (+ answers for Ask)  │                                ─► language pick + safety + recency
                                               │                    │  Radar: text ─► embed (1 call) ─► all calls ≥ θ ─► counts by
                        vectors (float16) + metadata (state, district,                                 region × month ÷ volume ─► z-score
                        crop, type, year, month) + region-month totals │                                ─► map + timeline + evidence
                                                                    │  Emerging: stored vectors (0 calls) ─► cluster ─► share jump
```

- **Stack (default):** Python + FastAPI. numpy cosine search (FAISS `IndexFlatIP` above about 300k rows). pandas + pyarrow. One HTML page with plain JS + Tailwind (CDN). A light map library with an India state GeoJSON (credit the source). Deploy on Hugging Face Spaces, with Render as the fallback. Streamlit only if desperate.
- **Embedding job:** batched, resumable (checkpoint every N rows), retries with backoff, running in the background from hour 1. Embed questions first. The radar needs only question vectors, and Ask needs answers too.
- **Corpus split:** the radar needs *dense* coverage of showcase states and years, so embed all their cleaned questions. Ask can use a stratified sample (every state, script and the top 150 crops). Size it by measured throughput: 30k / 100k / 250k+.
- **Consensus:** greedy grouping of answer vectors by cosine ≥ τ (fallback: agglomerative clustering). Weight each group by its dedupe counts. The representative is the group medoid, with the user's script preferred. τ is tuned on a small dev set. If grouping is noisy, show the top 3 answers with agreement counts. If the top similarity is too low, show "no close match, call KCC" instead.
- **Script → language:** count characters per Unicode block. Devanagari is Hindi, Marathi and others, so break the tie by state (Maharashtra → Marathi). Advisor mode maps state → script (Punjab → Gurmukhi, Gujarat → Gujarati, TN → Tamil, AP/Telangana → Telugu, …), checked against the data. Odisha and Karnataka answers are mostly English.
- **Radar maths:**
  - `rate = matches / total calls` per region-month, with the totals counted from the raw rows.
  - `z = (rate − mean of the same month in earlier years) / std`, or a rolling 12-month baseline.
  - Flag above a threshold, with a minimum-count guard for small regions.
  - θ is tuned on about 100 hand-labelled match / no-match calls.
- **Without the API:** the corpus vectors are on disk. Cache the vectors for every example, demo, test and radar query. "Find similar" from any result uses stored vectors, with 0 calls. On a cache miss, show a clear message plus the examples. Where vectors live in the deploy (Space storage or an HF dataset repo) is TBD.
- **API facts are TBD** (dimension, max length, batch size, rate limit, prefixes). Measure them and record them in [docs/MODEL_CALLS.md](docs/MODEL_CALLS.md).

## 5. Data

- **Primary:** Hugging Face [`Omegaindebt/Kisan_Call_Centre_Transcripts`](https://huggingface.co/datasets/Omegaindebt/Kisan_Call_Centre_Transcripts): 1,000,000 rows, 122 MB parquet, 2009–2024, 37 states.
  - Columns: `StateName, DistrictName, BlockName, Season, Sector, Category, Crop, QueryType, QueryText, KccAns, CreatedOn, year, month`.
  - Sectors: about 776k Agriculture, 205k Horticulture, 9.6k Animal Husbandry, 1.8k Fisheries.
  - Examples: *"ASKING ABOUT ATTACK OF WILT IN GARLIC"* → a Marathi answer; *"Fertilizer dose information of Sesame"* → Gujarati; *"Asking about tuberose seedrate"* → Tamil.
- **Official sources (cite in the README):** **AIKosh** ("Kisan Call Centre (KCC) transcripts of farmers' queries and answers"), the **data.gov.in** KCC transcripts catalogue and API, and KCC-CHAKSHU (ICAR). Publisher: Ministry of Agriculture & Farmers Welfare / KCC.
- **Radar data risk (be honest about it):** the HF copy is 1M rows over 15 years, so the signal is thin. "lumpy" has only **29 keyword hits**. Plan: **pull extra KCC rows for the showcase states and years from the data.gov.in KCC API** (it needs a free data.gov.in API key, which is not a model; keep it in `.env`).
- **Safety list:** the banned and restricted pesticides from DPPQS / CIB&RC (ppqs.gov.in; APEDA FarmerConnect also lists them). Hand-make a CSV of names, status and common spellings, including Indian-script spellings.
- **Profiling (2,500 random rows, 14 Dec, estimates):**
  - **~37% junk** (weather, market price, "contact helpline", numeric codes). "Farmer asked query on weather" alone is ~14%.
  - Answer script: ~59% Latin, ~29% Devanagari, and the rest Gujarati, Gurmukhi, Telugu, Tamil, Bengali and Kannada.
  - **Every question is English**, which is exactly why cross-lingual search matters.
  - Median answer length is 82 characters. About 10% of calls are about schemes (PM-KISAN etc.), so those are covered for free.
  - Expect ~500k usable rows after cleaning.
- **Real events already seen in the data:** "lumpy" peaks in 2022 in Gujarat and Rajasthan, and "pink bollworm" peaks in Punjab and Haryana in 2021–23. Still to check: locust 2020 (Rajasthan) and fall armyworm 2018–19 (Karnataka).
- **Cleaning (rules):**
  - Drop QueryType Weather and Market Information, numeric junk codes, "contact KVK / helpline"-only answers, and answers under 25 characters.
  - Normalise the questions (lowercase, collapse spaces, strip "farmer asked / asking about").
  - Dedupe (question + answer) and keep the count as agreement evidence.
  - Hold out 2,000 rows for evaluation.
  - Keep the raw region-month totals for the radar's normalisation.
- **Licences:** data.gov.in is usually GODL-India, and AIKosh and the HF card are TBD. Still to verify. The data stays under its own terms.

## 6. Evaluation

Results are reported as tables. The full protocol is in [docs/EVALUATION.md](docs/EVALUATION.md):

- **E1** automatic retrieval with a BM25 baseline, including cross-lingual results by language
- **E2** a human-written test set
- **E3** consensus vs top-1
- **E4** system numbers
- **E5** failures
- **E6** radar backtest on real outbreaks

## 7. Risks and fallbacks

| Risk | Fallback |
|---|---|
| Low rate limit | Index 30k high-quality rows for Ask, but keep dense question coverage for the radar showcase states and years |
| Thin radar signal | data.gov.in rows for the showcase states; show state × quarter instead of district × month; report it honestly |
| Param 2 weak on a language (e.g. Santali) | Report it in E5. Demo the strong languages. |
| API down or slow | A cache of every example and test query. Retries with backoff. |
| Noisy answer grouping | Top 3 answers + agreement counts |
| Running out of time | Follow the cut order in §3. Never cut search, problem watch, the evaluation or the README. |
