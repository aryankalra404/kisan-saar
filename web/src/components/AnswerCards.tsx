"use client";

import { useState } from "react";
import type { AskResult, Group, Row, Safety } from "@/lib/api";

const sameLang = (a: string, b: string) =>
  a === b || (["Hindi", "Marathi", "Konkani"].includes(a) && ["Hindi", "Marathi", "Konkani"].includes(b));

function years(g: Group) {
  return g.years[0] === g.years[1] ? `${g.years[0]}` : `${g.years[0]}–${g.years[1]}`;
}

export function SafetyWarning({ flags }: { flags: Safety[] }) {
  if (!flags?.length) return null;
  return (
    <div className="mt-3 flex gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200">
      <span aria-hidden>⚠️</span>
      <span>
        Names{" "}
        {flags.map((f, i) => (
          <span key={f.name}>
            {i > 0 && ", "}
            <b>{f.name}</b> ({f.status} in India)
          </span>
        ))}
        . Old KCC advice can predate a ban: check with your local KVK before using it.
      </span>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className="rounded-lg border border-soil-200 bg-white px-3 py-1.5 text-sm font-medium text-leaf-800 hover:bg-leaf-50"
    >
      {done ? "Copied ✓" : "Copy answer"}
    </button>
  );
}

export function GroupCard({ g, rank, target }: { g: Group; rank: number; target: string }) {
  const a = g.answer;
  const top = rank === 0;
  return (
    <article
      className={`rise rounded-2xl bg-white p-5 shadow-sm ring-1 ${top ? "ring-2 ring-leaf-500" : "ring-soil-200"}`}
      style={{ animationDelay: `${rank * 70}ms` }}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
        {top ? (
          <span className="rounded-full bg-leaf-100 px-2.5 py-1 text-leaf-800">✓ Most common advice</span>
        ) : (
          <span className="rounded-full bg-soil-100 px-2.5 py-1 text-soil-500">Other advice</span>
        )}
        <span
          className={`rounded-full px-2.5 py-1 ${sameLang(a.lang, target) ? "bg-leaf-50 text-leaf-700" : "bg-sun-100 text-sun-700"}`}
        >
          {sameLang(a.lang, target) ? `In ${a.lang}` : `Written in ${a.lang}`}
        </span>
        {a.crop && <span className="rounded-full bg-soil-100 px-2.5 py-1 text-soil-500">{a.crop}</span>}
      </div>
      <p className={`mt-3 whitespace-pre-wrap leading-relaxed ${top ? "text-xl" : "text-base"}`}>{a.answer}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-soil-500">
        <span>
          <b className="text-leaf-800">{g.count}</b> past KCC answer{g.count === 1 ? "" : "s"} gave this advice
        </span>
        <span>{years(g)}</span>
        <span>{g.states.join(", ")}</span>
      </div>
      <p className="mt-1 text-sm text-soil-500">Answered for: “{a.question}”</p>
      <SafetyWarning flags={a.safety} />
      <div className="mt-4">
        <CopyButton text={a.answer} />
      </div>
    </article>
  );
}

export function GlassBox({ res, rows }: { res: AskResult; rows: number }) {
  return (
    <details className="group rounded-2xl bg-white p-5 shadow-sm ring-1 ring-soil-200">
      <summary className="cursor-pointer list-none font-semibold text-leaf-800">
        <span className="mr-2 inline-block transition group-open:rotate-90">▸</span>
        Why these answers? Matched calls, scores and model calls
      </summary>
      <p className="mt-3 text-sm text-soil-500">
        Your question was read as <b>{res.query_lang}</b>. Param 2 Embedding compared its meaning with{" "}
        {rows.toLocaleString()} past calls; the questions below are what it matched, even when they share no words with
        yours. Model calls for this search: <b className="text-leaf-800">{res.model_calls}</b>
        {res.model_calls === 0 && " (vector already cached)"}.
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-soil-500">
            <tr>
              <th className="py-2 pr-3 font-medium">Score</th>
              <th className="py-2 pr-3 font-medium">Past question</th>
              <th className="py-2 pr-3 font-medium">Answer language</th>
              <th className="py-2 font-medium">State · year</th>
            </tr>
          </thead>
          <tbody>
            {res.matches.map((m: Row, i) => (
              <tr key={i} className="border-t border-soil-100">
                <td className="py-2 pr-3 font-mono">{m.similarity.toFixed(2)}</td>
                <td className="py-2 pr-3">{m.question}</td>
                <td className="py-2 pr-3">{m.lang}</td>
                <td className="py-2">
                  {m.state} · {m.year}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
