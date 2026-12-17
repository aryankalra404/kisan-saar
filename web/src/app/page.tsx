"use client";

import { useEffect, useState } from "react";
import { HowItWorks } from "@/components/HowItWorks";
import { AdvisorPanel, AskPanel, RadarPanel } from "@/components/Panels";
import { isLive, loadMeta, type Meta } from "@/lib/api";

type Tab = "ask" | "advisor" | "radar";

const TABS: { id: Tab; icon: string; label: string; who: string }[] = [
  { id: "ask", icon: "🌾", label: "Ask", who: "Farmers" },
  { id: "advisor", icon: "🎧", label: "Advisor mode", who: "KCC advisors" },
  { id: "radar", icon: "📡", label: "Problem radar", who: "Officials & KVKs" },
];

export default function Home() {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [tab, setTab] = useState<Tab>("ask");
  const [askQ, setAskQ] = useState<{ q: string; n: number } | null>(null);
  const [radarQ, setRadarQ] = useState<string | undefined>();

  useEffect(() => {
    loadMeta().then((m) => {
      setMeta(m);
      // Shareable links: ?q=...&tab=radar|advisor
      const p = new URLSearchParams(window.location.search);
      const t = p.get("tab") as Tab | null;
      if (t && TABS.some((x) => x.id === t)) setTab(t);
      if (p.get("q") && (!t || t === "ask")) setAskQ({ q: p.get("q")!, n: 0 });
      if (p.get("q") && t === "radar") setRadarQ(p.get("q")!);
    });
  }, []);

  const langs = meta
    ? Object.entries(meta.languages)
        .filter(([, n]) => n >= 50)
        .map(([l]) => l)
    : [];

  return (
    <main>
      <header className="bg-leaf-800 text-white">
        <div className="mx-auto max-w-5xl px-4 pb-10 pt-8">
          <div className="flex items-center justify-between gap-4">
            <p className="text-2xl font-bold tracking-tight">
              KisanSaar <span className="font-normal text-leaf-200">· किसानसार</span>
            </p>
            <a href="#how" className="text-sm text-leaf-100 underline-offset-4 hover:underline">
              How it works
            </a>
          </div>
          <h1 className="mt-6 max-w-3xl text-3xl font-bold leading-tight sm:text-4xl">
            India&apos;s farmer helpline, searchable in every language.
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-leaf-100">
            Ask a crop or livestock question in your own language. Get the advice most Kisan Call Centre experts gave,
            in your language, and see how many of them agree.
          </p>
          {meta && (
            <p className="mt-4 text-sm text-leaf-200">
              {meta.rows.toLocaleString()} expert-answered calls · {meta.years[0]}–{meta.years[1]} · answers in{" "}
              {langs.join(", ")} · powered only by <b className="text-white">Param 2 Embedding</b> (BharatGen)
            </p>
          )}
        </div>
      </header>

      <div className="mx-auto -mt-5 max-w-5xl px-4">
        <nav className="flex gap-2 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-soil-200">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex flex-1 flex-col items-center rounded-xl px-3 py-2 transition sm:flex-row sm:justify-center sm:gap-2 ${
                tab === t.id ? "bg-leaf-700 text-white" : "text-leaf-900 hover:bg-leaf-50"
              }`}
            >
              <span className="whitespace-nowrap font-semibold">
                {t.icon} {t.label}
              </span>
              <span className={`text-xs ${tab === t.id ? "text-leaf-100" : "text-soil-500"}`}>for {t.who}</span>
            </button>
          ))}
        </nav>

        <div className="mt-5 pb-6">
          {!meta ? (
            <div className="h-40 animate-pulse rounded-2xl bg-soil-100" />
          ) : (
            <>
              {!isLive() && (
                <p className="mb-4 rounded-xl bg-sun-100 px-4 py-2 text-sm text-sun-700">
                  Hosted demo: answers were computed with Param 2 for {meta.cached?.length ?? 0} questions in 9
                  languages. Type your own and we suggest the closest. The full app answers any question live.
                </p>
              )}
              <div className={tab === "ask" ? "" : "hidden"}>
                <AskPanel key={askQ?.n ?? -1} meta={meta} initial={askQ?.q} />
              </div>
              <div className={tab === "advisor" ? "" : "hidden"}>
                <AdvisorPanel meta={meta} />
              </div>
              <div className={tab === "radar" ? "" : "hidden"}>
                <RadarPanel
                  key={radarQ ?? "radar"}
                  initial={radarQ}
                  meta={meta}
                  onAsk={(q) => {
                    setAskQ({ q, n: (askQ?.n ?? 0) + 1 });
                    setTab("ask");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              </div>
            </>
          )}
        </div>
      </div>

      {meta && <HowItWorks meta={meta} />}

      <footer className="border-t border-soil-200 bg-white">
        <div className="mx-auto max-w-5xl space-y-2 px-4 py-8 text-sm text-soil-500">
          <p>
            Advice is historical and general: always check with your local KVK or call the Kisan Call Centre on{" "}
            <b>1800-180-1551</b>.
          </p>
          <p>
            Data: Kisan Call Centre transcripts, Ministry of Agriculture &amp; Farmers Welfare (data.gov.in / AIKosh).
            Banned pesticides: DPPQS / CIB&amp;RC. Map: DataMeet (CC BY 4.0). Model: Param 2 Embedding by BharatGen, the
            only AI model in KisanSaar.
          </p>
          <p>
            <a className="text-leaf-700 underline" href="https://github.com/aryankalra404/kisan-saar">
              Source code, evaluation and model-call registry on GitHub
            </a>
          </p>
        </div>
      </footer>
    </main>
  );
}
