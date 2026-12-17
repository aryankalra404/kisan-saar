"use client";

import { Card, Columns, fmt, HBars, IndiaMap } from "@/components/Charts";
import type { Trend } from "@/lib/api";

export function TrendPanel({ t: raw, title }: { t: Trend; title: string }) {
  if (!raw?.matches) return null;
  // A few calls have no state recorded: keep them in the totals, not on the map or state lists.
  const t = { ...raw, by_state: raw.by_state.filter((s) => s.state && s.state.trim()) };
  const spikes = t.by_year.filter((y) => y.spike).map((y) => y.year);
  const first = t.by_year.find((y) => y.calls >= 2);
  const peak = [...t.by_year].sort((a, b) => b.per_10k - a.per_10k)[0];
  const top = t.by_state[0];
  const kpis = [
    { k: "Matching calls", v: fmt(t.matches) },
    { k: "First asked about", v: first ? String(first.year) : "–" },
    { k: "Peak year (share)", v: peak ? String(peak.year) : "–" },
    { k: "Highest share", v: top ? top.state : "–" },
  ];
  return (
    <div className="rise">
      <Card
        title={title}
        sub="Every past call whose meaning matches, in any language. Shares are per 10,000 calls from that state or year, so big states don't win just by size."
      >
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-soil-200 bg-soil-200 sm:grid-cols-4">
          {kpis.map((x) => (
            <div key={x.k} className="bg-soil-50 px-4 py-3">
              <p className="text-[12px] text-soil-500">{x.k}</p>
              <p className="truncate text-lg font-semibold text-ink">{x.v}</p>
            </div>
          ))}
        </div>
        {spikes.length > 0 && (
          <p className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-50 px-3 py-1.5 text-[13px] text-red-800">
            <span className="h-2 w-2 rounded-full bg-red-600" /> Unusual year (over 2 standard deviations above the
            rest): <b>{spikes.join(", ")}</b>
          </p>
        )}
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <div>
            <h4 className="mb-2 text-[13px] font-semibold text-soil-500">Where: share of each state&apos;s calls</h4>
            <IndiaMap
              points={t.by_state.map((s) => ({
                name: s.state,
                value: s.per_10k,
                label: `${fmt(s.calls)} calls · ${s.per_10k} per 10,000`,
              }))}
              legend="calls per 10,000 from the state"
            />
          </div>
          <div className="space-y-6">
            <div>
              <h4 className="mb-9 text-[13px] font-semibold text-soil-500">When: calls per 10,000, by year</h4>
              <Columns
                data={t.by_year.map((y) => ({ name: String(y.year), calls: y.per_10k, hint: `${y.calls} calls` }))}
                flag={(d) => spikes.includes(Number(d.name))}
                unit="per 10,000"
              />
            </div>
            <div>
              <h4 className="mb-2 text-[13px] font-semibold text-soil-500">Top states (per 10,000 calls)</h4>
              <HBars
                data={t.by_state.slice(0, 7).map((s) => ({ name: s.state, calls: s.per_10k, hint: `${s.calls} calls` }))}
                unit="per 10,000"
              />
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
