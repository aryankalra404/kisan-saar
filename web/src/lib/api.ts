// Data layer. With the Python server running (local, live), it calls /api/*: one Param 2
// call per new question. Deployed as a static site, it reads answers precomputed by the
// same engine (src/pipeline/export_static.py) from /data.

export type Safety = { name: string; status: string };
export type Row = {
  question: string;
  answer: string;
  lang: string;
  state: string;
  district: string;
  crop: string;
  type: string;
  year: number;
  month: number;
  agree: number;
  similarity: number;
  safety: Safety[];
};
export type Group = {
  answer: Row;
  count: number;
  matches: number;
  years: [number, number];
  states: string[];
  languages: Record<string, number>;
  in_target_lang: boolean;
};
export type YearPoint = { year: number; calls: number; per_10k: number; z?: number; spike?: boolean };
export type StatePoint = { state: string; calls: number; per_10k: number };
export type Trend = {
  matches: number;
  by_state: StatePoint[];
  by_year: YearPoint[];
  examples?: Row[];
  model_calls?: number;
};
export type AskResult = {
  query_lang: string;
  target_lang: string;
  groups: Group[];
  matches: Row[];
  no_match: boolean;
  model_calls: number;
  trend: Trend;
};
export type Offline = { error: "offline"; message: string; near: string[] };
export type Example = { lang: string; q: string };
export type Meta = {
  rows: number;
  states: string[];
  languages: Record<string, number>;
  years: [number, number];
  live_model: boolean;
  static?: boolean;
  examples: { ask: Example[]; radar: Example[]; more?: Example[]; advisor?: string[] };
  cached?: { q: string; kind: "ask" | "radar" | "advisor" | "common" }[];
};

export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
let live = false;

export const isLive = () => live;
export const asset = (p: string) => `${BASE}${p}`;

export function norm(q: string) {
  return q.trim().split(/\s+/).join(" ");
}

/** 32-bit FNV-1a over UTF-8 bytes, hex. Same as fnv1a() in export_static.py. */
export function fnv1a(s: string) {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(s)) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
}

export async function loadMeta(): Promise<Meta> {
  try {
    const r = await fetch("/api/meta");
    if (r.ok && (r.headers.get("content-type") ?? "").includes("json")) {
      live = true;
      return r.json();
    }
  } catch {
    /* no server: static mode */
  }
  live = false;
  return (await fetch(asset("/data/meta.json"))).json();
}

function grams(s: string) {
  const t = ` ${s.toLowerCase()} `;
  const g = new Set<string>();
  for (let i = 0; i < t.length - 2; i++) g.add(t.slice(i, i + 3));
  return g;
}

/** Closest cached questions by spelling overlap (character trigrams). Plain string maths, not a model. */
export function nearest(meta: Meta, q: string, kinds: string[]) {
  const a = grams(q);
  return (meta.cached ?? [])
    .filter((c) => kinds.includes(c.kind))
    .map((c) => {
      const b = grams(c.q);
      let n = 0;
      for (const x of a) if (b.has(x)) n++;
      return { q: c.q, s: n / (a.size + b.size - n || 1) };
    })
    .sort((x, y) => y.s - x.s)
    .slice(0, 5)
    .filter((x) => x.s > 0.08)
    .map((x) => x.q);
}

async function getStatic<T>(meta: Meta, kind: "ask" | "radar", q: string, state = "", lang = ""): Promise<T | Offline> {
  const r = await fetch(asset(`/data/r/${fnv1a([kind, norm(q), state, lang].join("|"))}.json`));
  if (r.ok) return r.json();
  return {
    error: "offline",
    message:
      "The hosted demo has answers ready for the questions we embedded with Param 2. For a brand-new question, run KisanSaar yourself: it runs Param 2 from its open weights, no API key needed (see the README).",
    near: nearest(meta, q, kind === "radar" ? ["radar"] : ["ask", "common", "radar"]),
  };
}

export async function ask(meta: Meta, q: string, state = "", lang = ""): Promise<AskResult | Offline> {
  if (!live) return getStatic<AskResult>(meta, "ask", q, state, lang);
  const r = await fetch(`/api/ask?${new URLSearchParams({ q, state, lang })}`);
  const j = await r.json();
  return j.error ? { ...j, near: [] } : j;
}

export async function radar(meta: Meta, q: string): Promise<Trend | Offline> {
  if (!live) return getStatic<Trend>(meta, "radar", q);
  const r = await fetch(`/api/radar?${new URLSearchParams({ q })}`);
  const j = await r.json();
  return j.error ? { ...j, near: [] } : j;
}

export const STATE_LANG: Record<string, string> = {
  Punjab: "Punjabi",
  Gujarat: "Gujarati",
  Maharashtra: "Marathi",
  Tamilnadu: "Tamil",
  Telangana: "Telugu",
  "Andhra Pradesh": "Telugu",
  Karnataka: "Kannada",
  Kerala: "Malayalam",
  "West Bengal": "Bengali",
  Odisha: "Odia",
};
