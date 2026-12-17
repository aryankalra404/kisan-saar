"use client";

import { useState } from "react";
import { Card, Columns, fmt, HBars } from "@/components/Charts";
import { BASE, type AskResult, type Group, type Row, type Safety } from "@/lib/api";

const DEV = ["Hindi", "Marathi", "Konkani"];
const sameLang = (a: string, b: string) => a === b || (DEV.includes(a) && DEV.includes(b));

function years(g: Group) {
  return g.years[0] === g.years[1] ? `${g.years[0]}` : `${g.years[0]}–${g.years[1]}`;
}

function countBy(xs: string[]) {
  const m = new Map<string, number>();
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m.entries()].map(([name, calls]) => ({ name, calls }));
}

export function SafetyWarning({ flags }: { flags: Safety[] }) {
  if (!flags?.length) return null;
  return (
    <div className="mt-4 flex gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[14px] text-red-800">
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

function ActionButton({ onClick, href, children }: { onClick?: () => void; href?: string; children: React.ReactNode }) {
  const cls =
    "inline-flex items-center gap-1.5 rounded-lg border border-soil-200 bg-white px-3 py-1.5 text-[13px] font-medium text-leaf-800 transition hover:border-leaf-200 hover:bg-leaf-50";
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {children}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {children}
    </button>
  );
}

function shareLink(q: string) {
  if (typeof window === "undefined") return "";
  return `${window.location.origin}${BASE}/?q=${encodeURIComponent(q)}`;
}

export function GroupCard({ g, rank, target, q }: { g: Group; rank: number; target: string; q: string }) {
  const [copied, setCopied] = useState<"" | "answer" | "link">("");
  const a = g.answer;
  const top = rank === 0;
  const copy = (text: string, what: "answer" | "link") => {
    void navigator.clipboard.writeText(text);
    setCopied(what);
    setTimeout(() => setCopied(""), 1500);
  };
  const wa = `https://wa.me/?text=${encodeURIComponent(
    `${a.answer}\n\n(${g.count} Kisan Call Centre answers gave this advice. Check with your local KVK.)\nKisanSaar: ${shareLink(q)}`,
  )}`;
  return (
    <article
      className={`rise relative overflow-hidden rounded-2xl bg-white p-6 shadow-[0_1px_2px_rgba(28,42,30,0.05)] ${
        top ? "border-2 border-leaf-500" : "border border-soil-200"
      }`}
      style={{ animationDelay: `${rank * 60}ms` }}
    >
      {top && <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-leaf-500 via-leaf-600 to-sun-500" />}
      <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold">
        {top ? (
          <span className="rounded-full bg-leaf-700 px-2.5 py-1 text-white">✓ Most common advice</span>
        ) : (
          <span className="rounded-full bg-soil-100 px-2.5 py-1 text-soil-500">Other advice #{rank + 1}</span>
        )}
        <span
          className={`rounded-full px-2.5 py-1 ${
            sameLang(a.lang, target) ? "bg-leaf-50 text-leaf-700" : "bg-sun-100 text-sun-700"
          }`}
        >
          {sameLang(a.lang, target) ? `In ${a.lang}` : `Written in ${a.lang}`}
        </span>
        {a.crop && <span className="rounded-full bg-soil-100 px-2.5 py-1 text-soil-500">{a.crop}</span>}
      </div>
      <p className={`mt-4 whitespace-pre-wrap leading-relaxed text-ink ${top ? "text-[21px]" : "text-[16px]"}`}>
        {a.answer}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-soil-500">
        <span>
          <b className="text-[15px] text-leaf-800">{g.count}</b> past KCC answer{g.count === 1 ? "" : "s"} gave this
        </span>
        <span>📅 {years(g)}</span>
        <span className="truncate">📍 {g.states.join(", ")}</span>
      </div>
      <p className="mt-1 text-[13px] text-soil-500">Logged question: “{a.question}”</p>
      <SafetyWarning flags={a.safety} />
      <div className="mt-5 flex flex-wrap gap-2">
        <ActionButton onClick={() => copy(a.answer, "answer")}>{copied === "answer" ? "Copied ✓" : "⧉ Copy answer"}</ActionButton>
        <ActionButton href={wa}>
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-[#25D366]" aria-hidden>
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.7-.1-1.6-.5-3.6-1.7-5-3.4-1.2-1.4-1.9-3-2-3.6-.1-.6.3-1.5.8-1.9.3-.2.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2c.1.2.1.4 0 .6l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.6 2 1.1.9 2 1.2 2.3 1.4.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.4Z" />
          </svg>
          Share on WhatsApp
        </ActionButton>
        <ActionButton onClick={() => copy(shareLink(q), "link")}>{copied === "link" ? "Link copied ✓" : "🔗 Copy link"}</ActionButton>
      </div>
    </article>
  );
}

/** Right-hand evidence column: how strongly past experts agree, and what the match is built on. */
export function Evidence({ res, rows }: { res: AskResult; rows: number }) {
  const total = res.groups.reduce((s, g) => s + g.count, 0) || 1;
  const top = res.groups[0];
  const pct = Math.round((100 * top.count) / total);
  const langs = countBy(res.matches.map((m) => m.lang)).sort((a, b) => b.calls - a.calls);
  const yrs = countBy(res.matches.map((m) => String(m.year))).sort((a, b) => a.name.localeCompare(b.name));
  const best = Math.max(...res.matches.map((m) => m.similarity));
  return (
    <aside className="space-y-4 lg:sticky lg:top-20">
      <Card title="Expert agreement" sub="How the matched past answers split between different advice.">
        <div className="flex items-end gap-3">
          <p className="text-4xl font-bold tracking-tight text-leaf-700">{pct}%</p>
          <p className="pb-1 text-[13px] leading-snug text-soil-500">
            {top.count} of {total} matched answers
            <br />
            give the top advice
          </p>
        </div>
        <div className="mt-3 flex h-3 gap-[2px] overflow-hidden rounded-full">
          {res.groups.map((g, i) => (
            <span
              key={i}
              title={`${i === 0 ? "Top advice" : `Advice #${i + 1}`}: ${g.count} answers`}
              className={i === 0 ? "bg-leaf-600" : "bg-soil-200"}
              style={{ width: `${(100 * g.count) / total}%` }}
            />
          ))}
        </div>
        <div className="mt-4">
          <HBars
            data={res.groups.map((g, i) => ({ name: i === 0 ? "Top advice" : `Advice #${i + 1}`, calls: g.count }))}
            unit="answers"
            nameWidth="6rem"
          />
        </div>
      </Card>
      <Card
        title="Languages of the matched answers"
        sub="The language each matched expert answer was written in. Most of these calls were logged by the operator in English."
      >
        <HBars data={langs} unit="calls" nameWidth="5.5rem" />
      </Card>
      {yrs.length > 1 && (
        <Card title="When these calls were made">
          <div className="pt-6">
            <Columns data={yrs} height={80} />
          </div>
        </Card>
      )}
      <Card title="Under the hood">
        <dl className="grid grid-cols-2 gap-y-2 text-[13px]">
          <dt className="text-soil-500">Question read as</dt>
          <dd className="text-right font-medium">
            {res.query_lang === "Hindi" ? "Hindi or Marathi" : res.query_lang}
          </dd>
          <dt className="text-soil-500">Calls compared</dt>
          <dd className="text-right font-medium tabular-nums">{fmt(rows)}</dd>
          <dt className="text-soil-500">Best match score</dt>
          <dd className="text-right font-mono">{best.toFixed(3)}</dd>
          <dt className="text-soil-500">Param 2 calls</dt>
          <dd className="text-right font-medium">
            {res.model_calls}
            {res.model_calls === 0 && <span className="text-soil-500"> (cached)</span>}
          </dd>
        </dl>
      </Card>
    </aside>
  );
}

export function GlassBox({ res }: { res: AskResult }) {
  return (
    <details className="group rounded-2xl border border-soil-200 bg-white p-5">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-leaf-800">
        <span className="inline-block transition group-open:rotate-90">▸</span>
        Why these answers? See every matched call and its similarity score
      </summary>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead className="text-soil-500">
            <tr className="border-b border-soil-200">
              <th className="py-2 pr-3 font-medium">Score</th>
              <th className="py-2 pr-3 font-medium">Past question (as logged)</th>
              <th className="py-2 pr-3 font-medium">Answer language</th>
              <th className="py-2 font-medium">State · year</th>
            </tr>
          </thead>
          <tbody>
            {res.matches.map((m: Row, i) => (
              <tr key={i} className="border-b border-soil-100 last:border-0">
                <td className="py-2 pr-3">
                  <span className="inline-flex items-center gap-2 font-mono">
                    <span className="h-1.5 w-10 rounded-full bg-soil-100">
                      <span
                        className="block h-1.5 rounded-full bg-leaf-600"
                        style={{ width: `${Math.max(5, ((m.similarity - 0.6) / 0.3) * 100)}%` }}
                      />
                    </span>
                    {m.similarity.toFixed(2)}
                  </span>
                </td>
                <td className="py-2 pr-3">{m.question}</td>
                <td className="py-2 pr-3">{m.lang}</td>
                <td className="whitespace-nowrap py-2">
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
