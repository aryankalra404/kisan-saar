"use client";

import { useEffect, useState, type FormEvent } from "react";
import { GlassBox, GroupCard } from "@/components/AnswerCards";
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

export function Chips({ items, onPick }: { items: Example[]; onPick: (q: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((e) => (
        <button
          key={e.q}
          type="button"
          onClick={() => onPick(e.q)}
          className="rounded-full bg-leaf-50 px-3 py-1.5 text-left text-sm text-leaf-900 ring-1 ring-leaf-100 transition hover:bg-leaf-100"
        >
          {e.q}
          {e.lang && <span className="ml-1.5 text-xs text-leaf-600">{e.lang}</span>}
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
      className="flex gap-2"
    >
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 rounded-xl border-2 border-soil-200 bg-white px-4 py-3 text-lg outline-none transition focus:border-leaf-500"
      />
      <button
        type="submit"
        disabled={busy}
        className="flex min-w-24 items-center justify-center rounded-xl bg-leaf-700 px-5 text-lg font-semibold text-white transition hover:bg-leaf-800 disabled:opacity-70"
      >
        {busy ? <span className="spinner" /> : label}
      </button>
    </form>
  );
}

function OfflineCard({ res, onPick }: { res: Offline; onPick: (q: string) => void }) {
  return (
    <div className="rise rounded-2xl bg-white p-5 shadow-sm ring-1 ring-soil-200">
      <p>{res.message}</p>
      {res.near.length > 0 && (
        <>
          <p className="mt-3 text-sm font-semibold text-soil-500">Closest questions we have answers for:</p>
          <div className="mt-2">
            <Chips items={res.near.map((q) => ({ q, lang: "" }))} onPick={onPick} />
          </div>
        </>
      )}
    </div>
  );
}

function AskResults({ res, meta, onPick }: { res: AskResult | Offline; meta: Meta; onPick: (q: string) => void }) {
  if (isOffline(res)) return <OfflineCard res={res} onPick={onPick} />;
  if (res.no_match)
    return (
      <div className="rise rounded-2xl bg-white p-5 shadow-sm ring-1 ring-soil-200">
        <b>No close match in past KCC calls.</b> Please call the Kisan Call Centre on <b>1800-180-1551</b> (free) or
        visit your local KVK.
      </div>
    );
  return (
    <div className="space-y-4">
      {res.groups.map((g, i) => (
        <GroupCard key={i} g={g} rank={i} target={res.target_lang} />
      ))}
      <GlassBox res={res} rows={meta.rows} />
      <TrendPanel t={res.trend} title="Where and when farmers asked this" />
    </div>
  );
}

export function useAsk(meta: Meta) {
  const [res, setRes] = useState<AskResult | Offline | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (q: string, state = "", lang = "") => {
    if (!q.trim()) return;
    setBusy(true);
    try {
      setRes(await ask(meta, q, state, lang));
    } finally {
      setBusy(false);
    }
  };
  return { res, busy, run };
}

export function AskPanel({ meta, initial }: { meta: Meta; initial?: string }) {
  const [q, setQ] = useState(initial ?? "");
  const { res, busy, run } = useAsk(meta);
  useEffect(() => {
    if (initial) void run(initial);
    // Run once for the question this panel was opened with (shared link or radar hand-off).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pick = (x: string) => {
    setQ(x);
    void run(x);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-soil-200">
        <SearchBox
          value={q}
          setValue={setQ}
          onSubmit={() => run(q)}
          busy={busy}
          placeholder="Ask in any language… e.g. कापसावर गुलाबी बोंडअळी"
          label="Ask"
        />
        <p className="mt-3 text-sm text-soil-500">
          Type in any Indian language, in its own script or in English letters. Try one:
        </p>
        <div className="mt-2">
          <Chips items={meta.examples.ask} onPick={pick} />
        </div>
        {meta.examples.more && meta.examples.more.length > 0 && (
          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-medium text-leaf-700">
              {meta.examples.more.length} more questions in 9 languages
            </summary>
            <div className="mt-2">
              <Chips items={meta.examples.more} onPick={pick} />
            </div>
          </details>
        )}
      </div>
      {res && <AskResults res={res} meta={meta} onPick={pick} />}
    </div>
  );
}

export function AdvisorPanel({ meta }: { meta: Meta }) {
  const [q, setQ] = useState("");
  const [state, setState] = useState(meta.states.includes("Punjab") ? "Punjab" : meta.states[0]);
  const { res, busy, run } = useAsk(meta);
  const go = (x: string) => run(x, state, STATE_LANG[state] ?? "");
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-soil-200">
        <p className="mb-3 text-soil-500">
          For Kisan Call Centre advisors: type the farmer&apos;s question in English as you log it, pick their state,
          and get the consensus answer <b>in that state&apos;s language</b>, ready to copy.
        </p>
        <SearchBox
          value={q}
          setValue={setQ}
          onSubmit={() => go(q)}
          busy={busy}
          placeholder="e.g. pink bollworm in cotton"
          label="Find"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="text-sm text-soil-500">
            Farmer&apos;s state{" "}
            <select
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="ml-1 rounded-lg border border-soil-200 bg-white px-2 py-1.5 text-ink"
            >
              {meta.states.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          {STATE_LANG[state] && <span className="text-sm text-leaf-700">→ answers in {STATE_LANG[state]}</span>}
        </div>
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
      {res && <AskResults res={res} meta={meta} onPick={(x) => (setQ(x), void go(x))} />}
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
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-soil-200">
        <p className="mb-3 text-soil-500">
          For agriculture officials and KVKs: describe a pest or disease in any language. See which states and years
          farmers called about it, as a share of all their calls, with unusual years flagged.
        </p>
        <SearchBox
          value={q}
          setValue={setQ}
          onSubmit={() => run(q)}
          busy={busy}
          placeholder="e.g. मक्के में फॉल आर्मीवर्म"
          label="Watch"
        />
        <div className="mt-3">
          <Chips
            items={meta.examples.radar}
            onPick={(x) => {
              setQ(x);
              void run(x);
            }}
          />
        </div>
      </div>
      {res &&
        (isOffline(res) ? (
          <OfflineCard
            res={res}
            onPick={(x) => {
              setQ(x);
              void run(x);
            }}
          />
        ) : (
          <>
            <TrendPanel t={res} title="Problem radar" />
            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-soil-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-leaf-900">Closest past calls</h3>
                <button
                  type="button"
                  onClick={() => onAsk(q)}
                  className="rounded-lg bg-leaf-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-leaf-800"
                >
                  What did experts advise for this? →
                </button>
              </div>
              <ul className="mt-3 divide-y divide-soil-100 text-sm">
                {(res.examples ?? []).map((m: Row, i) => (
                  <li key={i} className="flex gap-3 py-2">
                    <span className="font-mono text-soil-500">{m.similarity.toFixed(2)}</span>
                    <span className="flex-1">{m.question}</span>
                    <span className="text-soil-500">
                      {m.state} · {m.year}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        ))}
    </div>
  );
}
