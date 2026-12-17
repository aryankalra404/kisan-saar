# Evaluation method

[← README](../README.md) · [Model calls](MODEL_CALLS.md) · **Results: [evaluation/RESULTS.md](../evaluation/RESULTS.md)**

Every number is produced by [`evaluation/run_eval.py`](../evaluation/run_eval.py). Nothing is estimated by hand.

**Baseline:** BM25 keyword search (Okapi BM25, k1 = 1.5, b = 0.75) over the same 91k "question + answer" texts. It is keyword maths, not a model, and is used only here.

**Metrics:** Hit@k (at least one relevant result in the top k) · P@5 (share of the top 5 that are relevant) · MRR@10.

## E1. Retrieval on held-out KCC calls

2,000 calls are held out before the index is built: 250 from each language with at least 1,000 answers (English, Hindi, Marathi, Gujarati, Tamil, Telugu, Punjabi, Bengali). Calls with the same question are removed from the index too, so a query can't find itself. Calls whose crop or query type is "Others" are skipped.

A retrieved call is **relevant if it has the same crop and the same query type** (for example "Wheat" + "Plant Protection") as the held-out call. This label is strict and under-counts relevance, but it treats both methods the same way.

- **E1a:** the held-out call's English question is the query.
- **E1b, cross-lingual:** the held-out call's regional-language **answer** is the query (for example a Tamil answer about paddy blast). This simulates a farmer writing in their own language. Reported per language.

## E2. Hand-written farmer questions

54 short farmer-style questions, 6 each in Hindi, Punjabi, Marathi, Gujarati, Tamil, Telugu, Bengali, romanised Hindi and English ([test_questions.json](../evaluation/test_questions.json)). Each is labelled with the crop and the problem it is about. A top-5 result is relevant if its question or crop names **both** the crop and the problem. Some translations were drafted with an AI assistant. The questions are not in the corpus.

For each question, [e2_outputs.csv](../evaluation/e2_outputs.csv) records what the product returned: the top matched question, the consensus answer, its language and how many past answers agree.

## E4. System

Ask latency with a cached query vector (search, grouping and safety only) and with one live model call, plus model calls per request.
