"use client";

import { useEffect, useMemo, useState } from "react";
import { asset, type StatePoint, type Trend, type YearPoint } from "@/lib/api";

type MapData = { width: number; height: number; states: { name: string; d: string }[] };

// KCC state names differ from map names ("Tamilnadu", "Jharkand"): compare letters only.
const key = (s: string) =>
  s
    .toLowerCase()
    .replace(/&|\band\b/g, "")
    .replace(/[^a-z]/g, "")
    .replace("jharkand", "jharkhand")
    .replace("orissa", "odisha");

let mapCache: Promise<MapData> | null = null;

export function IndiaMap({ points }: { points: StatePoint[] }) {
  const [map, setMap] = useState<MapData | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  useEffect(() => {
    mapCache ??= fetch(asset("/data/india.json")).then((r) => r.json());
    mapCache.then(setMap);
  }, []);
  const byKey = useMemo(() => new Map(points.map((p) => [key(p.state), p])), [points]);
  const max = Math.max(1, ...points.map((p) => p.per_10k));
  if (!map) return <div className="aspect-[6/7] animate-pulse rounded-xl bg-soil-100" />;
  const h = hover ? byKey.get(key(hover)) : undefined;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${map.width} ${map.height}`} className="w-full" role="img" aria-label="Map of India by state">
        {map.states.map((s) => {
          const p = byKey.get(key(s.name));
          const t = p ? 0.15 + 0.85 * (p.per_10k / max) : 0;
          return (
            <path
              key={s.name}
              d={s.d}
              onMouseEnter={() => setHover(s.name)}
              onMouseLeave={() => setHover(null)}
              fill={p ? `rgba(47, 94, 53, ${t.toFixed(3)})` : "#efeadb"}
              stroke={hover === s.name ? "#1a3520" : "#fff"}
              strokeWidth={hover === s.name ? 1.6 : 0.7}
            >
              <title>{p ? `${s.name}: ${p.calls} calls (${p.per_10k} per 10k)` : `${s.name}: no matching calls`}</title>
            </path>
          );
        })}
      </svg>
      <div className="pointer-events-none absolute left-2 top-2 rounded-lg bg-white/90 px-3 py-2 text-sm shadow-sm ring-1 ring-soil-200">
        {hover ? (
          <>
            <b>{hover}</b>
            <br />
            {h ? `${h.calls} calls · ${h.per_10k} per 10,000` : "no matching calls"}
          </>
        ) : (
          <span className="text-soil-500">Hover a state</span>
        )}
      </div>
      <p className="mt-1 text-xs text-soil-500">
        Darker = more calls about this, per 10,000 calls from that state. Boundaries: DataMeet (CC BY 4.0).
      </p>
    </div>
  );
}

export function YearBars({ years }: { years: YearPoint[] }) {
  if (!years.length) return <p className="text-sm text-soil-500">Not enough matching calls.</p>;
  const max = Math.max(...years.map((y) => y.per_10k));
  return (
    <div className="flex h-44 items-end gap-1.5">
      {years.map((y) => (
        <div key={y.year} className="flex flex-1 flex-col items-center gap-1" title={`${y.year}: ${y.calls} calls`}>
          <span className="text-[11px] text-soil-500">{y.calls}</span>
          <div
            className={`w-full rounded-t-md ${y.spike ? "bg-red-600" : "bg-leaf-600"}`}
            style={{ height: `${Math.max(4, (110 * y.per_10k) / max)}px` }}
          />
          <span className="text-[11px] text-soil-500">{String(y.year).slice(2)}</span>
        </div>
      ))}
    </div>
  );
}

export function TrendPanel({ t, title }: { t: Trend; title: string }) {
  if (!t?.matches) return null;
  const spikes = t.by_year.filter((y) => y.spike).map((y) => y.year);
  const first = t.by_year.find((y) => y.calls >= 2);
  return (
    <section className="rise rounded-2xl bg-white p-5 shadow-sm ring-1 ring-soil-200">
      <h3 className="text-lg font-semibold text-leaf-900">{title}</h3>
      <p className="mt-1 text-sm text-soil-500">
        <b className="text-leaf-800">{t.matches.toLocaleString()}</b> past calls are about this.
        {first && (
          <>
            {" "}
            First asked about in <b className="text-leaf-800">{first.year}</b>.
          </>
        )}
        {spikes.length > 0 && <b className="text-red-700"> Unusual year: {spikes.join(", ")}.</b>}
      </p>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div>
          <h4 className="mb-2 text-sm font-semibold text-soil-500">Where (share of each state&apos;s calls)</h4>
          <IndiaMap points={t.by_state} />
        </div>
        <div>
          <h4 className="mb-2 text-sm font-semibold text-soil-500">When (calls per year, count on top)</h4>
          <YearBars years={t.by_year} />
          <h4 className="mb-2 mt-6 text-sm font-semibold text-soil-500">Top states</h4>
          <ul className="space-y-1.5 text-sm">
            {t.by_state.slice(0, 6).map((s) => (
              <li key={s.state} className="flex items-center gap-2">
                <span className="w-32 shrink-0 truncate">{s.state}</span>
                <span className="h-2.5 flex-1 rounded-full bg-soil-100">
                  <span
                    className="block h-2.5 rounded-full bg-leaf-600"
                    style={{ width: `${(100 * s.per_10k) / t.by_state[0].per_10k}%` }}
                  />
                </span>
                <span className="w-16 text-right text-soil-500">{s.calls} calls</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
