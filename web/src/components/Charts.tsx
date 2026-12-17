"use client";

// Small, dependency-free charts. One hue (leaf green) for magnitude; red only for flagged years.
// Every mark has a hover label; bar lists carry their values as text so nothing is colour-only.

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { asset } from "@/lib/api";

export type Datum = { name: string; calls: number; hint?: string };

export const fmt = (n: number) => n.toLocaleString("en-IN");

export function lakh(n: number) {
  if (n >= 1e7) return `${(n / 1e7).toFixed(1)} crore`;
  if (n >= 1e5) return `${(n / 1e5).toFixed(1)} lakh`;
  return fmt(n);
}

export function Card({
  title,
  sub,
  children,
  className = "",
  right,
}: {
  title?: string;
  sub?: ReactNode;
  children: ReactNode;
  className?: string;
  right?: ReactNode;
}) {
  return (
    <section className={`rounded-2xl border border-soil-200 bg-white p-5 shadow-[0_1px_2px_rgba(28,42,30,0.04)] ${className}`}>
      {(title || right) && (
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            {title && <h3 className="text-[15px] font-semibold text-ink">{title}</h3>}
            {sub && <p className="mt-0.5 text-[13px] leading-snug text-soil-500">{sub}</p>}
          </div>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

/** Horizontal bar list: name, bar, value. Values are printed, so the bar is a second encoding. */
export function HBars({
  data,
  unit = "calls",
  nameWidth = "8.5rem",
  max,
}: {
  data: Datum[];
  unit?: string;
  nameWidth?: string;
  max?: number;
}) {
  const m = max ?? Math.max(1, ...data.map((d) => d.calls));
  return (
    <ul className="space-y-[7px]">
      {data.map((d) => (
        <li
          key={d.name}
          className="group grid items-center gap-3 text-[13px]"
          style={{ gridTemplateColumns: `minmax(0, ${nameWidth}) 1fr auto` }}
          title={`${d.name}: ${fmt(d.calls)} ${unit}${d.hint ? ` · ${d.hint}` : ""}`}
        >
          <span className="truncate text-ink/80">{d.name}</span>
          <span className="h-2.5 rounded-full bg-soil-100">
            <span
              className="block h-2.5 rounded-full bg-leaf-600 transition-colors group-hover:bg-leaf-800"
              style={{ width: `${Math.max(1.5, (100 * d.calls) / m)}%` }}
            />
          </span>
          <span className="min-w-12 text-right tabular-nums text-soil-500">{fmt(d.calls)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Vertical columns with a hover tooltip. `flag` marks columns drawn in red (e.g. unusual years). */
export function Columns({
  data,
  height = 150,
  flag,
  unit = "calls",
}: {
  data: Datum[];
  height?: number;
  flag?: (d: Datum) => boolean;
  unit?: string;
}) {
  const [h, setH] = useState<number | null>(null);
  const m = Math.max(1, ...data.map((d) => d.calls));
  const step = Math.ceil(data.length / 8);
  if (!data.length) return <p className="text-sm text-soil-500">Not enough data.</p>;
  return (
    <div className="relative select-none">
      <div className="flex items-end gap-[2px] border-b border-soil-200" style={{ height }}>
        {data.map((d, i) => (
          <div
            key={d.name}
            className="flex h-full flex-1 cursor-default items-end"
            onMouseEnter={() => setH(i)}
            onMouseLeave={() => setH(null)}
          >
            <div
              className={`w-full rounded-t-[4px] transition-colors ${
                flag?.(d) ? "bg-red-600" : h === i ? "bg-leaf-800" : "bg-leaf-600"
              }`}
              style={{ height: `${Math.max(1.5, (100 * d.calls) / m)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-[2px] text-[11px] tabular-nums text-soil-500">
        {data.map((d, i) => (
          <span key={d.name} className="flex-1 text-center">
            {i % step === 0 || i === data.length - 1 ? (data.length > 10 ? `'${d.name.slice(-2)}` : d.name) : ""}
          </span>
        ))}
      </div>
      {h !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-lg bg-leaf-900 px-2.5 py-1.5 text-xs text-white shadow-lg"
          style={{ left: `${(100 * (h + 0.5)) / data.length}%`, transform: "translate(-50%, -110%)" }}
        >
          <b>{data[h].name}</b> · {fmt(data[h].calls)} {unit}
          {data[h].hint ? ` · ${data[h].hint}` : ""}
        </div>
      )}
    </div>
  );
}

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Season calendar: each row is a crop, each cell its share of that crop's calls in a month. */
export function Season({ crops, share }: { crops: string[]; share: number[][] }) {
  const [h, setH] = useState<[number, number] | null>(null);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] border-separate" style={{ borderSpacing: 2 }}>
        <thead>
          <tr>
            <th className="w-28" />
            {MONTHS.map((m, i) => (
              <th key={i} className="pb-1 text-center text-[11px] font-medium text-soil-500">
                {m}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {crops.map((c, r) => {
            const mx = Math.max(...share[r], 0.0001);
            return (
              <tr key={c}>
                <td className="whitespace-nowrap pr-3 text-[13px] text-ink/80">{c}</td>
                {share[r].map((v, k) => (
                  <td
                    key={k}
                    onMouseEnter={() => setH([r, k])}
                    onMouseLeave={() => setH(null)}
                    className={`h-7 rounded-[4px] ${h && h[0] === r && h[1] === k ? "ring-2 ring-leaf-900" : ""}`}
                    style={{ background: `rgba(47, 94, 53, ${(0.06 + 0.94 * (v / mx)).toFixed(3)})` }}
                    title={`${c}, ${MONTH_NAMES[k]}: ${(100 * v).toFixed(1)}% of its calls`}
                  />
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 h-4 text-[12px] text-soil-500">
        {h
          ? `${crops[h[0]]} in ${MONTH_NAMES[h[1]]}: ${(100 * share[h[0]][h[1]]).toFixed(1)}% of all its calls`
          : "Darker = a bigger share of that crop's calls fall in that month. Hover a cell."}
      </p>
    </div>
  );
}

type MapData = { width: number; height: number; states: { name: string; d: string }[] };
export type MapPoint = { name: string; value: number; label: string };

// KCC state names differ from map names ("Tamilnadu", "Jharkand"): compare letters only.
export const stateKey = (s: string) => {
  const k = s
    .toLowerCase()
    .replace(/&|\band\b/g, "")
    .replace(/[^a-z]/g, "")
    .replace("jharkand", "jharkhand")
    .replace("orissa", "odisha");
  if (k === "anislands" || k.startsWith("andaman")) return "andaman";
  if (k.startsWith("dadra") || k.startsWith("daman")) return "dnhdd";
  return k;
};

let mapCache: Promise<MapData> | null = null;

export function IndiaMap({ points, legend }: { points: MapPoint[]; legend: string }) {
  const [map, setMap] = useState<MapData | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  useEffect(() => {
    mapCache ??= fetch(asset("/data/india.json")).then((r) => r.json());
    mapCache.then(setMap);
  }, []);
  const byKey = useMemo(() => new Map(points.map((p) => [stateKey(p.name), p])), [points]);
  const max = Math.max(1, ...points.map((p) => p.value));
  if (!map) return <div className="aspect-[8/9] animate-pulse rounded-xl bg-soil-100" />;
  const hp = hover ? byKey.get(stateKey(hover)) : undefined;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${map.width} ${map.height}`} className="w-full" role="img" aria-label={`Map of India: ${legend}`}>
        {map.states.map((s) => {
          const p = byKey.get(stateKey(s.name));
          const t = p ? 0.12 + 0.88 * Math.sqrt(p.value / max) : 0;
          return (
            <path
              key={s.name}
              d={s.d}
              onMouseEnter={() => setHover(s.name)}
              onMouseLeave={() => setHover(null)}
              fill={p ? `rgba(47, 94, 53, ${t.toFixed(3)})` : "#efeadb"}
              stroke={hover === s.name ? "#13261a" : "#ffffff"}
              strokeWidth={hover === s.name ? 1.8 : 0.8}
              className="transition-[stroke-width]"
            >
              <title>{p ? `${s.name}: ${p.label}` : `${s.name}: no data`}</title>
            </path>
          );
        })}
      </svg>
      <div className="pointer-events-none absolute left-1 top-1 rounded-lg border border-soil-200 bg-white/95 px-3 py-2 text-[13px] shadow-sm">
        {hover ? (
          <>
            <b className="text-ink">{hover}</b>
            <br />
            <span className="text-soil-500">{hp ? hp.label : "no matching calls"}</span>
          </>
        ) : (
          <span className="text-soil-500">Hover a state</span>
        )}
      </div>
      <div className="mt-2 flex items-center gap-2 text-[11px] text-soil-500">
        <span>Less</span>
        <span className="h-2 w-24 rounded-full bg-gradient-to-r from-[rgba(47,94,53,0.12)] to-[rgba(47,94,53,1)]" />
        <span>More</span>
        <span className="ml-auto">{legend}</span>
      </div>
    </div>
  );
}
