"use client";

import { useEffect, useState } from "react";
import { asset, type Meta } from "@/lib/api";

type M = { n: number; "hit@1": number; "hit@5": number; "mrr@10": number };
type Results = {
  e1a: Record<"bm25" | "param2", M>;
  e1b: Record<"bm25" | "param2", M>;
  e1b_by_lang: Record<string, Record<"bm25" | "param2", M>>;
  e2: Record<"bm25" | "param2", M>;
  e4: Record<string, string | number>;
};

const pct = (x: number) => `${Math.round(100 * x)}%`;

function Compare({ label, sub, m }: { label: string; sub: string; m: Record<"bm25" | "param2", M> }) {
  return (
    <div className="rounded-xl bg-soil-50 p-4 ring-1 ring-soil-200">
      <p className="font-semibold text-leaf-900">{label}</p>
      <p className="text-xs text-soil-500">{sub}</p>
      {(["param2", "bm25"] as const).map((k) => (
        <div key={k} className="mt-2 flex items-center gap-2 text-sm">
          <span className="w-20 shrink-0">{k === "param2" ? "Param 2" : "Keywords"}</span>
          <span className="h-3 flex-1 rounded-full bg-soil-200">
            <span
              className={`block h-3 rounded-full ${k === "param2" ? "bg-leaf-600" : "bg-soil-500"}`}
              style={{ width: pct(m[k]["hit@5"]) }}
            />
          </span>
          <b className="w-10 text-right">{pct(m[k]["hit@5"])}</b>
        </div>
      ))}
    </div>
  );
}

export function HowItWorks({ meta }: { meta: Meta }) {
  const [r, setR] = useState<Results | null>(null);
  useEffect(() => {
    fetch(asset("/data/results.json"))
      .then((x) => x.json())
      .then(setR)
      .catch(() => {});
  }, []);
  const steps = [
    ["1M", "Kisan Call Centre calls (2009–2024), Ministry of Agriculture data"],
    ["329k", "usable calls after rule-based cleaning: no weather or price calls, no personal data"],
    [meta.rows.toLocaleString(), "calls embedded once with Param 2: every regional-language answer, plus Hindi and English"],
    ["1", "Param 2 call per new question. Grouping, language, safety and radar are plain maths"],
  ];
  return (
    <section id="how" className="mx-auto max-w-5xl px-4 py-12">
      <h2 className="text-2xl font-bold text-leaf-900">How it works</h2>
      <p className="mt-2 max-w-3xl text-soil-500">
        Farmers ask in Marathi or Tamil; the Kisan Call Centre logged the question in English and the expert answered
        in the farmer&apos;s language. Keyword search can&apos;t connect them. <b>Param 2 Embedding</b> compares meaning,
        so a Marathi question finds the English-logged call and its Marathi answer.
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(([n, t]) => (
          <div key={t} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-soil-200">
            <p className="text-3xl font-bold text-leaf-700">{n}</p>
            <p className="mt-1 text-sm text-soil-500">{t}</p>
          </div>
        ))}
      </div>
      <ol className="mt-6 grid gap-3 text-sm md:grid-cols-3">
        <li className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-soil-200">
          <b className="text-leaf-800">Find.</b> Embed the question (1 call) and take the 40 past calls closest in
          meaning, in any language.
        </li>
        <li className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-soil-200">
          <b className="text-leaf-800">Agree.</b> Group answers that give the same advice and show the one most experts
          gave, in your language when it exists. Flag banned pesticides.
        </li>
        <li className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-soil-200">
          <b className="text-leaf-800">Watch.</b> Count meaning-matched calls by state and year, as a share of all calls,
          to show where and when a problem appears.
        </li>
      </ol>

      {r && (
        <>
          <h3 className="mt-10 text-xl font-bold text-leaf-900">Measured, not claimed</h3>
          <p className="mt-1 max-w-3xl text-sm text-soil-500">
            Share of searches with a correct result in the top 5, Param 2 against keyword search (BM25) on the same
            calls. Full tables, method and failures are in the repository.
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <Compare label="English questions" sub={`${r.e1a.param2.n.toLocaleString()} held-out KCC calls`} m={r.e1a} />
            <Compare
              label="Farmer's own language"
              sub={`${r.e1b.param2.n.toLocaleString()} held-out answers as queries`}
              m={r.e1b}
            />
            <Compare label="Hand-written questions" sub="54 questions, 9 languages" m={r.e2} />
          </div>
          <div className="mt-4 overflow-x-auto rounded-2xl bg-white p-4 shadow-sm ring-1 ring-soil-200">
            <p className="mb-2 text-sm font-semibold text-leaf-900">Cross-lingual, by language (top-5 hit rate)</p>
            <table className="w-full text-sm">
              <tbody>
                {Object.entries(r.e1b_by_lang).map(([lang, v]) => (
                  <tr key={lang} className="border-t border-soil-100">
                    <td className="py-1.5 pr-3">{lang}</td>
                    <td className={`py-1.5 pr-3 ${v.param2["hit@5"] >= v.bm25["hit@5"] ? "font-semibold text-leaf-700" : ""}`}>
                      Param 2 {pct(v.param2["hit@5"])}
                    </td>
                    <td className={`py-1.5 ${v.bm25["hit@5"] > v.param2["hit@5"] ? "font-semibold" : "text-soil-500"}`}>
                      Keywords {pct(v.bm25["hit@5"])}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-soil-500">
              Strongest for Hindi, Marathi, Punjabi, Gujarati and Tamil. Weaker than keywords for Telugu and Bengali, and
              for Hindi typed in English letters: we report that rather than hide it.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
