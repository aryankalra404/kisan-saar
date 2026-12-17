"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/Charts";
import { SectionHead } from "@/components/Explore";
import { asset, type Meta } from "@/lib/api";

type M = { n: number; "hit@1": number; "hit@5": number; "mrr@10": number };
type Pair = Record<"bm25" | "param2", M>;
type Results = { e1a: Pair; e1b: Pair; e1b_by_lang: Record<string, Pair>; e2: Pair; e4: Record<string, string | number> };

const pct = (x: number) => `${Math.round(100 * x)}%`;

function Compare({ label, sub, m }: { label: string; sub: string; m: Pair }) {
  const gain = Math.round(100 * (m.param2["hit@5"] - m.bm25["hit@5"]));
  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[15px] font-semibold text-ink">{label}</p>
          <p className="text-[12px] text-soil-500">{sub}</p>
        </div>
        <span className="rounded-full bg-leaf-50 px-2 py-0.5 text-[12px] font-semibold text-leaf-700">+{gain} pts</span>
      </div>
      {(["param2", "bm25"] as const).map((k) => (
        <div key={k} className="mt-3">
          <div className="mb-1 flex justify-between text-[13px]">
            <span className={k === "param2" ? "font-medium text-ink" : "text-soil-500"}>
              {k === "param2" ? "Param 2 Embedding" : "Keyword search (BM25)"}
            </span>
            <b className={k === "param2" ? "text-leaf-700" : "text-soil-500"}>{pct(m[k]["hit@5"])}</b>
          </div>
          <span className="block h-2.5 rounded-full bg-soil-100">
            <span
              className={`block h-2.5 rounded-full ${k === "param2" ? "bg-leaf-600" : "bg-soil-500/60"}`}
              style={{ width: pct(m[k]["hit@5"]) }}
            />
          </span>
        </div>
      ))}
    </Card>
  );
}

const STEPS = [
  {
    n: "01",
    t: "Clean",
    d: "1M KCC calls → 3.3 lakh usable ones. Rules drop weather and price calls, empty answers and every trace of personal data.",
  },
  {
    n: "02",
    t: "Embed once",
    d: "91,231 calls (every regional-language answer, plus Hindi and English) turned into 2048-number meaning vectors by Param 2.",
  },
  {
    n: "03",
    t: "Find",
    d: "Your question is embedded with 1 Param 2 call. The 40 past calls closest in meaning are found, in any language.",
  },
  {
    n: "04",
    t: "Agree",
    d: "Answers giving the same advice are grouped; the one most experts gave is shown, in your language, banned pesticides flagged.",
  },
  {
    n: "05",
    t: "Watch",
    d: "Matching calls are counted by state and year, per 10,000 calls, to show where and when a problem appears.",
  },
];

export function HowItWorks({ meta }: { meta: Meta }) {
  return (
    <section id="how" className="scroll-mt-20 border-t border-soil-200">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <SectionHead eyebrow="How it works" title="One model, called once per question">
          Farmers ask in Marathi or Tamil; the operator logs the question in English; the expert answers in the
          farmer&apos;s language. Keyword search can&apos;t connect them. <b className="text-ink">Param 2 Embedding</b>{" "}
          compares meaning, so a Marathi question finds the English-logged call and its Marathi answer.
        </SectionHead>
        <ol className="mt-8 grid gap-4 md:grid-cols-5">
          {STEPS.map((s, i) => (
            <li key={s.n} className="relative rounded-2xl border border-soil-200 bg-white p-5">
              <p className="font-mono text-[13px] font-semibold text-leaf-600">{s.n}</p>
              <p className="mt-1 text-[17px] font-semibold text-ink">{s.t}</p>
              <p className="mt-2 text-[13px] leading-relaxed text-soil-500">{s.d}</p>
              {i < STEPS.length - 1 && (
                <span className="absolute -right-3 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-soil-200 bg-white text-[12px] text-soil-500 md:flex">
                  →
                </span>
              )}
            </li>
          ))}
        </ol>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <Card title="Model calls, all of them">
            <ul className="space-y-2 text-[14px] text-ink/90">
              <li>
                <b>MC-1</b> · each indexed call, once, offline ({meta.rows.toLocaleString("en-IN")} texts)
              </li>
              <li>
                <b>MC-2</b> · example and test questions, offline (cache)
              </li>
              <li>
                <b>MC-3</b> · your question, <b>1 call</b> (0 if cached)
              </li>
            </ul>
            <p className="mt-3 text-[13px] text-soil-500">
              Grouping, language detection, safety flags, the radar and every chart on this page are plain code: cosine
              similarity, counting and Unicode ranges.
            </p>
          </Card>
          <Card title="What KisanSaar never does">
            <ul className="space-y-2 text-[14px] text-ink/90">
              <li>✕ Write or rewrite advice. Every answer is a real KCC answer, word for word.</li>
              <li>✕ Use an LLM, translation, speech or any model other than Param 2.</li>
              <li>✕ Show personal data. Names, phone and Aadhaar numbers are removed before indexing.</li>
            </ul>
          </Card>
        </div>
      </div>
    </section>
  );
}

export function ResultsSection() {
  const [r, setR] = useState<Results | null>(null);
  useEffect(() => {
    fetch(asset("/data/results.json"))
      .then((x) => x.json())
      .then(setR)
      .catch(() => {});
  }, []);
  if (!r) return null;
  return (
    <section id="results" className="scroll-mt-20 border-t border-soil-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <SectionHead eyebrow="Measured, not claimed" title="Param 2 beats keyword search on the same calls">
          Share of searches with a correct result in the top 5, against BM25 keyword search over the same 91,231 calls.
          The method, full tables and every per-question output are in the repository.
        </SectionHead>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <Compare label="English questions" sub={`${r.e1a.param2.n.toLocaleString("en-IN")} held-out KCC calls`} m={r.e1a} />
          <Compare label="Farmer's own language" sub={`${r.e1b.param2.n.toLocaleString("en-IN")} held-out answers as queries`} m={r.e1b} />
          <Compare label="Hand-written questions" sub="54 questions, 9 languages" m={r.e2} />
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <Card title="Cross-lingual search, by language" sub="Top-5 hit rate when the farmer's answer is the query.">
            <ul className="space-y-3">
              {Object.entries(r.e1b_by_lang)
                .sort((a, b) => b[1].param2["hit@5"] - a[1].param2["hit@5"])
                .map(([lang, v]) => {
                  const win = v.param2["hit@5"] >= v.bm25["hit@5"];
                  return (
                    <li key={lang} className="grid grid-cols-[5.5rem_1fr_6.5rem] items-center gap-3 text-[13px]">
                      <span className="text-ink/80">{lang}</span>
                      <span className="relative h-5">
                        <span className="absolute inset-y-0 left-0 my-auto h-2.5 w-full rounded-full bg-soil-100" />
                        <span
                          className="absolute inset-y-0 left-0 my-auto h-2.5 rounded-full bg-leaf-600"
                          style={{ width: pct(v.param2["hit@5"]) }}
                        />
                        <span
                          className="absolute inset-y-0 my-auto h-5 w-[3px] rounded-full bg-ink/70"
                          style={{ left: pct(v.bm25["hit@5"]) }}
                          title={`Keywords: ${pct(v.bm25["hit@5"])}`}
                        />
                      </span>
                      <span className="text-right tabular-nums">
                        <b className={win ? "text-leaf-700" : "text-ink"}>{pct(v.param2["hit@5"])}</b>
                        <span className="text-soil-500"> vs {pct(v.bm25["hit@5"])}</span>
                      </span>
                    </li>
                  );
                })}
            </ul>
            <p className="mt-3 flex items-center gap-4 text-[12px] text-soil-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-5 rounded-full bg-leaf-600" /> Param 2
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-[3px] rounded-full bg-ink/70" /> Keyword search
              </span>
            </p>
          </Card>
          <Card title="Where it falls short" sub="Reported, not hidden.">
            <ul className="space-y-3 text-[14px] leading-relaxed text-ink/90">
              <li>
                <b>Telugu and Bengali</b> trail keyword search: few KCC answers exist in them to anchor the match.
              </li>
              <li>
                <b>Hindi typed in English letters</b> matches by sound (“dhan” → rice storage). Devanagari works far
                better.
              </li>
              <li>
                <b>Similar-looking pests</b> can be confused: Gujarati “white grub” matched “white fly”.
              </li>
              <li>
                <b>Tried and rejected:</b> adding keyword scores to Param 2 gained under 2 points. Not worth a second
                index.
              </li>
            </ul>
            <p className="mt-4 text-[13px] text-soil-500">
              Speed: {String(r.e4.ask_ms_p50_cached)} ms per search once the question is embedded; about{" "}
              {(Number(r.e4.ask_ms_live_one_call) / 1000).toFixed(1)} s with a live Param 2 call.
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
}
