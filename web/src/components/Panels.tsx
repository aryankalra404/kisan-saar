"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Evidence, GlassBox, GroupCard } from "@/components/AnswerCards";
import { Card } from "@/components/Charts";
import { TrendPanel } from "@/components/Trend";
import {
  ask,
  isLive,
  radar,
  STATE_LANG,
  type AskResult,
  type Example,
  type Meta,
  type Offline,
  type Row,
  type Trend,
} from "@/lib/api";

const isOffline = (x: unknown): x is Offline => !!x && (x as Offline).error === "offline";

export function Chips({ items, onPick, compact }: { items: Example[]; onPick: (q: string) => void; compact?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((e) => (
        <button
          key={e.q}
          type="button"
          onClick={() => onPick(e.q)}
          className={`rounded-full border border-soil-200 bg-white text-left text-ink/90 transition hover:border-leaf-500 hover:bg-leaf-50 ${
            compact ? "px-3 py-1 text-[13px]" : "px-3.5 py-1.5 text-[14px]"
          }`}
        >
          {e.q}
          {e.lang && <span className="ml-1.5 text-[11px] font-medium uppercase tracking-wide text-leaf-600">{e.lang}</span>}
        </button>
      ))}
    </div>
  );
}

function SearchBox({
  value,
  setValue,
  onSubmit,
  busy,
  placeholder,
  label,
}: {
  value: string;
  setValue: (v: string) => void;
  onSubmit: () => void;
  busy: boolean;
  placeholder: string;
  label: string;
}) {
  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        onSubmit();
      }}
      className="flex items-center gap-2 rounded-2xl border-2 border-soil-200 bg-white p-1.5 pl-4 transition focus-within:border-leaf-500 focus-within:shadow-[0_0_0_4px_rgba(77,138,79,0.12)]"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-none stroke-soil-500" strokeWidth={2} aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent py-2.5 text-[17px] outline-none placeholder:text-soil-500/70"
      />
      <button
        type="submit"
        disabled={busy}
        className="flex h-11 min-w-24 items-center justify-center rounded-xl bg-leaf-700 px-5 text-[15px] font-semibold text-white transition hover:bg-leaf-800 disabled:opacity-70"
      >
        {busy ? <span className="spinner" /> : label}
      </button>
    </form>
  );
}

function OfflineCard({ res, onPick }: { res: Offline; onPick: (q: string) => void }) {
  return (
    <Card className="rise">
      <p className="text-[15px]">{res.message}</p>
      {res.near.length > 0 && (
        <>
          <p className="mt-4 text-[13px] font-semibold text-soil-500">Closest questions we have answers for:</p>
          <div className="mt-2">
            <Chips items={res.near.map((q) => ({ q, lang: "" }))} onPick={onPick} />
          </div>
        </>
      )}
    </Card>
  );
}

function AskResults({
  res,
  q,
  meta,
  onPick,
}: {
  res: AskResult | Offline;
  q: string;
  meta: Meta;
  onPick: (q: string) => void;
}) {
  if (isOffline(res)) return <OfflineCard res={res} onPick={onPick} />;
  if (res.no_match)
    return (
      <Card className="rise">
        <b>No close match in past KCC calls.</b> Please call the Kisan Call Centre on <b>1800-180-1551</b> (free) or visit
        your local KVK.
      </Card>
    );
  return (
    <div className="space-y-5">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          {res.groups.map((g, i) => (
            <GroupCard key={i} g={g} rank={i} target={res.target_lang} q={q} />
          ))}
          <GlassBox res={res} />
        </div>
        <Evidence res={res} rows={meta.rows} />
      </div>
      <TrendPanel t={res.trend} title="Where and when farmers asked about this" />
    </div>
  );
}

export function useAsk(meta: Meta) {
  const [res, setRes] = useState<AskResult | Offline | null>(null);
  const [asked, setAsked] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (q: string, state = "", lang = "") => {
    if (!q.trim()) return;
    setBusy(true);
    try {
      setRes(await ask(meta, q, state, lang));
      setAsked(q);
    } finally {
      setBusy(false);
    }
  };
  return { res, asked, busy, run };
}

const scrollToApp = () => document.getElementById("app")?.scrollIntoView({ behavior: "smooth" });

export function AskPanel({ meta, initial }: { meta: Meta; initial?: string }) {
  const [q, setQ] = useState(initial ?? "");
  const { res, asked, busy, run } = useAsk(meta);
  useEffect(() => {
    if (initial) void run(initial);
    // Run once for the question this panel was opened with (shared link, hero or radar hand-off).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pick = (x: string) => {
    setQ(x);
    void run(x);
    scrollToApp();
  };
  return (
    <div className="space-y-5">
      <div>
        <SearchBox
          value={q}
          setValue={setQ}
          onSubmit={() => run(q)}
          busy={busy}
          placeholder="Ask in any language… e.g. कापसावर गुलाबी बोंडअळी"
          label="Ask"
        />
        <p className="mb-2 mt-4 text-[13px] text-soil-500">
          Type in any Indian language, in its own script or in English letters. Or try one:
        </p>
        <Chips items={meta.examples.ask} onPick={pick} />
        {meta.examples.more && meta.examples.more.length > 0 && (
          <details className="mt-3">
            <summary className="cursor-pointer text-[13px] font-medium text-leaf-700 hover:underline">
              Show {meta.examples.more.length} more questions in 9 languages
            </summary>
            <div className="mt-3">
              <Chips items={meta.examples.more} onPick={pick} compact />
            </div>
          </details>
        )}
      </div>
      {res && <AskResults res={res} q={asked} meta={meta} onPick={pick} />}
    </div>
  );
}

export function AdvisorPanel({ meta }: { meta: Meta }) {
  const [q, setQ] = useState("");
  const [state, setState] = useState(meta.states.includes("Punjab") ? "Punjab" : meta.states[0]);
  const { res, asked, busy, run } = useAsk(meta);
  const go = (x: string) => run(x, state, STATE_LANG[state] ?? "");
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-4 text-[15px] text-soil-500">
          For Kisan Call Centre advisors: type the farmer&apos;s question in English as you log it, pick their state, and
          get the consensus answer <b className="text-ink">in that state&apos;s language</b>, ready to read out or copy.
        </p>
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <SearchBox value={q} setValue={setQ} onSubmit={() => go(q)} busy={busy} placeholder="e.g. pink bollworm in cotton" label="Find" />
          <label className="flex items-center gap-2 rounded-2xl border-2 border-soil-200 bg-white px-4 text-[14px] text-soil-500">
            Farmer&apos;s state
            <select
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="h-12 bg-transparent font-medium text-ink outline-none"
            >
              {meta.states.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        {STATE_LANG[state] && (
          <p className="mt-3 text-[13px] text-leaf-700">→ Answers will be shown in {STATE_LANG[state]} where one exists</p>
        )}
        {!isLive() && meta.examples.advisor && (
          <div className="mt-3">
            <Chips
              items={meta.examples.advisor.map((x) => ({ q: x, lang: "" }))}
              onPick={(x) => {
                setQ(x);
                void go(x);
              }}
            />
          </div>
        )}
      </div>
      {res && <AskResults res={res} q={asked} meta={meta} onPick={(x) => (setQ(x), void go(x))} />}
    </div>
  );
}

export function RadarPanel({ meta, onAsk, initial }: { meta: Meta; onAsk: (q: string) => void; initial?: string }) {
  const [q, setQ] = useState(initial ?? "");
  const [res, setRes] = useState<Trend | Offline | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (x: string) => {
    if (!x.trim()) return;
    setBusy(true);
    try {
      setRes(await radar(meta, x));
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (initial) void run(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pick = (x: string) => {
    setQ(x);
    void run(x);
  };
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-4 text-[15px] text-soil-500">
          For agriculture officials and KVKs: describe a pest or disease in any language. See which states and years
          farmers called about it, as a share of all their calls, with unusual years flagged.
        </p>
        <SearchBox value={q} setValue={setQ} onSubmit={() => run(q)} busy={busy} placeholder="e.g. मक्के में फॉल आर्मीवर्म" label="Watch" />
        <div className="mt-4">
          <Chips items={meta.examples.radar} onPick={pick} />
        </div>
      </div>
      {res &&
        (isOffline(res) ? (
          <OfflineCard res={res} onPick={pick} />
        ) : (
          <>
            <TrendPanel t={res} title="Problem radar" />
            <Card
              title="Closest past calls"
              sub="The calls the radar counted, closest first."
              right={
                <button
                  type="button"
                  onClick={() => onAsk(q)}
                  className="shrink-0 rounded-lg bg-leaf-700 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-leaf-800"
                >
                  What did experts advise? →
                </button>
              }
            >
              <ul className="divide-y divide-soil-100 text-[14px]">
                {(res.examples ?? []).map((m: Row, i) => (
                  <li key={i} className="flex items-baseline gap-3 py-2.5">
                    <span className="font-mono text-[12px] text-soil-500">{m.similarity.toFixed(2)}</span>
                    <span className="flex-1">{m.question}</span>
                    <span className="whitespace-nowrap text-[12px] text-soil-500">
                      {m.state} · {m.year}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </>
        ))}
    </div>
  );
}
