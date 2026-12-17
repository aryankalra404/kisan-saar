"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Card, Columns, fmt, HBars, IndiaMap, lakh, Season, type Datum } from "@/components/Charts";
import { asset } from "@/lib/api";

type Stats = {
  calls: number;
  unique: number;
  years: [number, number];
  by_year: Datum[];
  by_lang: Datum[];
  by_state: Datum[];
  crops: Datum[];
  types: Datum[];
  sectors: Datum[];
  season: { crops: string[]; share: number[][] };
};

export function SectionHead({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="max-w-3xl">
      <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-leaf-600">{eyebrow}</p>
      <h2 className="mt-2 text-[28px] font-bold leading-tight tracking-tight text-ink sm:text-[34px]">{title}</h2>
      {children && <p className="mt-3 text-[16px] leading-relaxed text-soil-500">{children}</p>}
    </div>
  );
}

export function Explore() {
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => {
    fetch(asset("/data/stats.json"))
      .then((r) => r.json())
      .then(setS)
      .catch(() => {});
  }, []);
  if (!s) return null;
  const langs = s.by_lang.filter((l) => l.calls >= 50);
  const regional = s.by_lang.filter((l) => !["English", "Hindi"].includes(l.name)).reduce((a, l) => a + l.calls, 0);
  const kpis = [
    { v: lakh(s.calls), k: "farmer calls analysed", sub: `${lakh(s.unique)} unique questions after cleaning` },
    { v: String(s.by_state.length), k: "states and UTs", sub: "every call tagged with state and district" },
    { v: String(langs.length), k: "answer languages", sub: `${lakh(regional)} answers in regional languages` },
    { v: `${s.years[1] - s.years[0] + 1} yrs`, k: `${s.years[0]}–${s.years[1]}`, sub: "of Kisan Call Centre history" },
  ];
  return (
    <section id="explore" className="scroll-mt-20 border-t border-soil-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <SectionHead eyebrow="Explore the data" title="What India's farmers ask the helpline">
          The Kisan Call Centre log is also a map of Indian agriculture&apos;s problems. These counts cover every cleaned
          call, weighted by how often each question was asked. Counting only, no model.
        </SectionHead>
        <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-soil-200 bg-soil-200 lg:grid-cols-4">
          {kpis.map((x) => (
            <div key={x.k} className="bg-soil-50 p-5">
              <p className="text-3xl font-bold tracking-tight text-leaf-700">{x.v}</p>
              <p className="mt-1 text-[14px] font-medium text-ink">{x.k}</p>
              <p className="mt-0.5 text-[12px] text-soil-500">{x.sub}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-[1.05fr_1fr]">
          <Card title="Where the calls come from" sub="Calls by state. Hover the map for numbers.">
            <IndiaMap
              points={s.by_state.map((d) => ({ name: d.name, value: d.calls, label: `${fmt(d.calls)} calls` }))}
              legend="calls from the state"
            />
          </Card>
          <div className="grid gap-5">
            <Card title="Calls per year" sub="Logged calls in the public dataset, by year.">
              <div className="pt-8">
                <Columns data={s.by_year} height={130} />
              </div>
            </Card>
            <Card title="Top states" sub="By number of calls.">
              <HBars data={s.by_state.slice(0, 8)} />
            </Card>
          </div>
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          <Card title="What they ask about" sub="Problem type logged by the operator.">
            <HBars data={s.types.slice(0, 8)} nameWidth="9.5rem" />
          </Card>
          <Card title="Top crops" sub="Excluding calls with no crop.">
            <HBars data={s.crops.slice(0, 10)} nameWidth="6.5rem" />
          </Card>
          <Card
            title="Answer languages"
            sub="Regional answers are exactly what keyword search can't reach from another language."
          >
            <HBars data={s.by_lang.slice(0, 9)} nameWidth="5.5rem" />
          </Card>
        </div>
        <Card
          className="mt-5"
          title="Crop season calendar"
          sub="When farmers call about each crop: the share of a crop's calls in each month. Wheat peaks from November to February, paddy and cotton in September, mustard at sowing in September–October. The public dataset has almost no calls for March and June, so those columns are empty for every crop."
        >
          <Season crops={s.season.crops} share={s.season.share} />
        </Card>
      </div>
    </section>
  );
}
