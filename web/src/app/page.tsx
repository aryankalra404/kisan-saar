"use client";

import { useEffect, useState } from "react";
import { Explore } from "@/components/Explore";
import { HowItWorks, ResultsSection } from "@/components/HowItWorks";
import { AdvisorPanel, AskPanel, RadarPanel } from "@/components/Panels";
import { isLive, loadMeta, type Meta } from "@/lib/api";

type Tab = "ask" | "advisor" | "radar";

const TABS: { id: Tab; icon: string; label: string; who: string }[] = [
  { id: "ask", icon: "🌾", label: "Ask", who: "for farmers" },
  { id: "advisor", icon: "🎧", label: "Advisor mode", who: "for KCC advisors" },
  { id: "radar", icon: "📡", label: "Problem radar", who: "for officials & KVKs" },
];

const GITHUB = "https://github.com/aryankalra404/kisan-saar";

// Showcase questions: each is precomputed for the hosted demo, and each comes back in the asker's own
// language (checked against the exported results). n = past KCC answers that agree.
const SHOWCASE = [
  { q: "ਝੋਨੇ ਵਿੱਚ ਜ਼ਿੰਕ ਦੀ ਘਾਟ", lang: "Punjabi", en: "Zinc deficiency in paddy", n: 141 },
  { q: "कापसावर गुलाबी बोंडअळी नियंत्रण", lang: "Marathi", en: "Pink bollworm in cotton", n: 60 },
  { q: "કપાસમાં સફેદ માખી નિયંત્રણ", lang: "Gujarati", en: "Whitefly in cotton", n: 56 },
  { q: "நெல் பயிரில் இலை சுருட்டு புழு கட்டுப்பாடு", lang: "Tamil", en: "Leaf folder in paddy", n: 40 },
  { q: "गेहूं में पीला रतुआ रोग का इलाज", lang: "Hindi", en: "Yellow rust in wheat", n: 36 },
];

function Logo({ light }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
        <rect width="32" height="32" rx="9" className={light ? "fill-white/10" : "fill-leaf-700"} />
        <path d="M16 25V12" stroke="#f4d58a" strokeWidth="2" strokeLinecap="round" />
        <path d="M16 15c-4-1-6-4-6-7 4 0 6 3 6 7Z" fill="#c3ddb9" />
        <path d="M16 19c4-1 6.5-4 6.5-7.5-4 0-6.5 3.2-6.5 7.5Z" fill="#e1eedc" />
        <path d="M16 23c-3.5-.6-5.5-3-5.5-6 3.5.2 5.5 2.7 5.5 6Z" fill="#c3ddb9" />
      </svg>
      <span className={`text-[17px] font-bold tracking-tight ${light ? "text-white" : "text-ink"}`}>
        KisanSaar <span className={`font-normal ${light ? "text-leaf-200" : "text-soil-500"}`}>किसानसार</span>
      </span>
    </span>
  );
}

export default function Home() {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [tab, setTab] = useState<Tab>("ask");
  const [askQ, setAskQ] = useState<{ q: string; n: number } | null>(null);
  const [radarQ, setRadarQ] = useState<string | undefined>();
  const [scrolled, setScrolled] = useState(false);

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
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const goApp = (t: Tab) => {
    setTab(t);
    document.getElementById("app")?.scrollIntoView({ behavior: "smooth" });
  };
  const askNow = (q: string) => {
    setAskQ({ q, n: (askQ?.n ?? 0) + 1 });
    goApp("ask");
  };

  const langs = meta
    ? Object.entries(meta.languages)
        .filter(([, n]) => n >= 50)
        .map(([l]) => l)
    : [];

  return (
    <main>
      {/* Nav */}
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-colors ${
          scrolled ? "border-b border-soil-200 bg-white/85 backdrop-blur-md" : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <a href="#top" aria-label="KisanSaar home">
            <Logo light={!scrolled} />
          </a>
          <nav className={`hidden items-center gap-1 text-[14px] md:flex ${scrolled ? "text-ink/80" : "text-leaf-100"}`}>
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => goApp(t.id)}
                className={`rounded-lg px-3 py-1.5 transition ${scrolled ? "hover:bg-leaf-50" : "hover:bg-white/10"}`}
              >
                {t.label}
              </button>
            ))}
            {[
              ["#explore", "Data"],
              ["#how", "How it works"],
              ["#results", "Results"],
            ].map(([h, l]) => (
              <a key={h} href={h} className={`rounded-lg px-3 py-1.5 transition ${scrolled ? "hover:bg-leaf-50" : "hover:bg-white/10"}`}>
                {l}
              </a>
            ))}
          </nav>
          <a
            href={GITHUB}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition ${
              scrolled ? "bg-ink text-white hover:bg-leaf-900" : "bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/20"
            }`}
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4 fill-current" aria-hidden>
              <path d="M8 0a8 8 0 0 0-2.5 15.6c.4 0 .5-.2.5-.4v-1.5c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.3 1.9.9 2.4.7 0-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.1-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8a7.5 7.5 0 0 1 4 0c1.5-1 2.2-.8 2.2-.8.4 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.1 0 3.1-1.9 3.8-3.6 4 .3.3.6.8.6 1.5v2.2c0 .2.1.5.6.4A8 8 0 0 0 8 0Z" />
            </svg>
            GitHub
          </a>
        </div>
      </header>

      {/* Hero */}
      <section id="top" className="relative overflow-hidden bg-leaf-950 pb-28 pt-28 text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            background:
              "radial-gradient(60rem 30rem at 85% -10%, rgba(217,150,28,0.35), transparent 60%), radial-gradient(50rem 30rem at 0% 110%, rgba(77,138,79,0.55), transparent 60%)",
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "22px 22px" }}
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[12px] font-medium text-leaf-100 ring-1 ring-white/15">
              <span className="h-1.5 w-1.5 rounded-full bg-sun-500" /> Built on Param 2 Embedding by BharatGen
            </p>
            <h1 className="mt-5 text-[40px] font-bold leading-[1.05] tracking-tight sm:text-[54px]">
              India&apos;s farmer helpline,
              <br />
              <span className="text-leaf-200">searchable in every language.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-leaf-100/90">
              Ask a crop or livestock question in your own language. KisanSaar finds what Kisan Call Centre experts
              told farmers with the same problem, and shows the advice most of them gave, in your language.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => goApp("ask")}
                className="rounded-xl bg-white px-5 py-3 text-[15px] font-semibold text-leaf-900 shadow-lg shadow-black/20 transition hover:bg-leaf-50"
              >
                Ask a question →
              </button>
              <button
                type="button"
                onClick={() => goApp("radar")}
                className="rounded-xl px-5 py-3 text-[15px] font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/10"
              >
                Open the problem radar
              </button>
            </div>
            {meta && (
              <dl className="mt-10 grid max-w-xl grid-cols-3 gap-6 border-t border-white/10 pt-6">
                <div>
                  <dt className="text-[12px] text-leaf-200">Expert answers indexed</dt>
                  <dd className="text-2xl font-bold">{meta.rows.toLocaleString("en-IN")}</dd>
                </div>
                <div>
                  <dt className="text-[12px] text-leaf-200">Answer languages</dt>
                  <dd className="text-2xl font-bold">{langs.length}</dd>
                </div>
                <div>
                  <dt className="text-[12px] text-leaf-200">Model calls per question</dt>
                  <dd className="text-2xl font-bold">1</dd>
                </div>
              </dl>
            )}
          </div>

          {/* Showcase */}
          <div className="rounded-3xl bg-white/[0.06] p-5 ring-1 ring-white/15 backdrop-blur">
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-leaf-200">Try it: five languages</p>
            <p className="mt-1 text-[14px] text-leaf-100/80">Real farmer questions. Click one to see the expert answer.</p>
            <ul className="mt-4 space-y-2">
              {SHOWCASE.map((x) => (
                <li key={x.q}>
                  <button
                    type="button"
                    onClick={() => askNow(x.q)}
                    className="group flex w-full items-center justify-between gap-3 rounded-xl bg-white/[0.07] px-4 py-2.5 text-left ring-1 ring-white/10 transition hover:bg-white/15"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[16px]">{x.q}</span>
                      <span className="block text-[12px] text-leaf-200/80">
                        {x.lang} · {x.en}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-[12px] text-leaf-100">
                      <span className="rounded-full bg-white/10 px-2 py-0.5 font-semibold tabular-nums">{x.n} agree</span>
                      <span className="transition group-hover:translate-x-0.5">→</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center gap-3 rounded-xl bg-white px-4 py-3 text-ink">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-leaf-100 text-lg">✓</span>
              <p className="text-[13px] leading-snug">
                Each finds calls the operator logged <b>in English</b>, and returns the expert&apos;s answer{" "}
                <b>in the farmer&apos;s own language</b>.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* App */}
      <section id="app" className="relative z-10 -mt-16 scroll-mt-20 px-4 pb-16">
        <div className="mx-auto max-w-6xl rounded-3xl border border-soil-200 bg-soil-50 shadow-[0_20px_60px_-20px_rgba(15,33,20,0.35)]">
          <div className="flex gap-1 overflow-x-auto rounded-t-3xl border-b border-soil-200 bg-white p-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex flex-1 items-center justify-center gap-2.5 whitespace-nowrap rounded-2xl px-4 py-3 transition ${
                  tab === t.id ? "bg-leaf-700 text-white shadow-sm" : "text-ink hover:bg-leaf-50"
                }`}
              >
                <span className="text-lg">{t.icon}</span>
                <span className="text-left leading-tight">
                  <span className="block text-[15px] font-semibold">{t.label}</span>
                  <span className={`block text-[12px] ${tab === t.id ? "text-leaf-100" : "text-soil-500"}`}>{t.who}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="p-5 sm:p-7">
            {!meta ? (
              <div className="h-40 animate-pulse rounded-2xl bg-soil-100" />
            ) : (
              <>
                {!isLive() && (
                  <p className="mb-5 flex gap-2 rounded-xl border border-sun-500/30 bg-sun-100 px-4 py-2.5 text-[13px] text-sun-700">
                    <span aria-hidden>ℹ️</span>
                    <span>
                      Hosted demo: answers are ready for {(meta.cached?.length ?? 0).toLocaleString("en-IN")} real
                      farmer questions in 9 languages, computed with Param 2. Type your own and we suggest the
                      closest. Run it yourself to ask anything: no API key needed.
                    </span>
                  </p>
                )}
                <div className={tab === "ask" ? "" : "hidden"}>
                  <AskPanel key={askQ?.n ?? -1} meta={meta} initial={askQ?.q} />
                </div>
                <div className={tab === "advisor" ? "" : "hidden"}>
                  <AdvisorPanel meta={meta} />
                </div>
                <div className={tab === "radar" ? "" : "hidden"}>
                  <RadarPanel key={radarQ ?? "radar"} initial={radarQ} meta={meta} onAsk={askNow} />
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <Explore />
      {meta && <HowItWorks meta={meta} />}
      <ResultsSection />

      {/* Footer */}
      <footer className="bg-leaf-950 text-leaf-100/80">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo light />
            <p className="mt-4 max-w-sm text-[14px] leading-relaxed">
              Advice is historical and general. Always check with your local Krishi Vigyan Kendra, or call the Kisan Call
              Centre free on <b className="text-white">1800-180-1551</b>.
            </p>
          </div>
          <div className="text-[14px]">
            <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-leaf-200">Project</p>
            <ul className="space-y-2">
              <li>
                <a className="hover:text-white" href={GITHUB}>
                  Source code
                </a>
              </li>
              <li>
                <a className="hover:text-white" href={`${GITHUB}/blob/main/docs/MODEL_CALLS.md`}>
                  Model-call registry
                </a>
              </li>
              <li>
                <a className="hover:text-white" href={`${GITHUB}/blob/main/evaluation/RESULTS.md`}>
                  Evaluation results
                </a>
              </li>
              <li>
                <a className="hover:text-white" href={`${GITHUB}/blob/main/docs/KisanSaar-deck.pdf`}>
                  Slides (PDF)
                </a>
              </li>
            </ul>
          </div>
          <div className="text-[13px] leading-relaxed">
            <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-leaf-200">Credits</p>
            <p>
              Data: Kisan Call Centre transcripts, Ministry of Agriculture &amp; Farmers Welfare (data.gov.in, AIKosh).
              Banned pesticides: DPPQS / CIB&amp;RC. Map: DataMeet (CC BY 4.0). Model: Param 2 Embedding by BharatGen, the
              only AI model in KisanSaar.
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
