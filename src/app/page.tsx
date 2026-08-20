"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { AppShell } from "@/components/app-shell";
import { KpiCard } from "@/components/kpi-card";
import { PlotlyChart } from "@/components/plotly-chart";
import { fetchChart, type ChartSpec } from "@/lib/charts";

const SUGGESTIONS = [
  { title: "What drives cost?", message: "What actually drives medical costs in this book?" },
  { title: "The loss-ratio mirage", message: "Why is loss-ratio analysis circular in this data?" },
  { title: "Who needs care first?", message: "Which members should we enroll in care management first, and why?" },
  { title: "Score a member", message: "Score a 52-year-old current smoker with hypertension and diabetes, BMI 31." },
];

const FINDINGS = [
  {
    n: 1,
    title: "Pricing is arithmetic",
    body: "The premium in this data is a formula reconstructed from medical costs — it matches 99.997% of premiums to the cent. The premium is derived from cost, so loss-ratio analysis here is circular, not a pricing verdict.",
  },
  {
    n: 2,
    title: "Demography is inert",
    body: "Region, sex, income, education — each explains less than 1% of the differences in members' costs. And nothing about a member predicts which plan they buy.",
  },
  {
    n: 3,
    title: "Clinical burden rules",
    body: "How many chronic conditions a member has explains cost better than anything else — more than smoking, more than age. Utilisation history adds the rest of the signal.",
  },
  {
    n: 4,
    title: "Money is concentrated",
    body: "The costliest 10% of members account for a third of all spending. A care programme aimed at that small group touches a third of the money.",
  },
];

type Kpis = {
  members: number;
  median_age: number;
  annual_medical_cost: { median: number; p90_threshold: number };
  portfolio_loss_ratio: number;
  spend_concentration: { top_decile_pct: number; gini: number };
  high_risk_share_pct: number;
};

export default function OverviewPage() {
  const [kpis, setKpis] = useState<Kpis | null>(null);
  const [drivers, setDrivers] = useState<ChartSpec | null>(null);
  const [lorenz, setLorenz] = useState<ChartSpec | null>(null);

  useEffect(() => {
    fetch("/meta/kpis.json")
      .then((r) => r.json())
      .then((d) => setKpis(d.kpis));
    fetchChart("cost_drivers_eta2").then(setDrivers);
    fetchChart("cost_concentration_lorenz").then(setLorenz);
  }, []);

  return (
    <AppShell page="overview" suggestions={SUGGESTIONS}>
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-12 py-8 space-y-8">
        {/* Hero Section */}
        <section className="relative overflow-hidden rounded-3xl border border-teal-600/30 bg-gradient-to-br from-teal-800 via-teal-900 to-slate-900 p-8 sm:p-10 text-white shadow-md">
          <div className="absolute -right-16 -top-16 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="relative z-10 max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-teal-200">
              <span className="h-2 w-2 rounded-full bg-cyan-400" />
              Data Science Interview Showcase
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              A 96,639-member health insurance book,
              <br />
              explained by an AI that shows its work.
            </h1>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-teal-100/90">
              Every answer is computed live from the audited data — never guessed. Ask
              questions in plain English, slice the portfolio yourself, score members with
              the production models, and explore the charts the analysis stands on.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {[
                "💬 Ask anything in plain English",
                "📊 Slice explorer — filter & compare",
                "🧮 Live member scoring",
                "📈 11 audited charts",
                "🤖 5 production models, explained",
              ].map((f) => (
                <span
                  key={f}
                  className="rounded-full border border-teal-400/30 bg-teal-500/15 px-3 py-1 text-[11px] font-semibold text-teal-100"
                >
                  {f}
                </span>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-3 text-xs font-semibold">
              <Link
                href="/chat"
                className="rounded-xl bg-cyan-400 px-5 py-2.5 text-slate-950 shadow-sm transition hover:bg-cyan-300 font-bold"
              >
                💬 Open Data Chat Studio →
              </Link>
              <Link
                href="/story"
                className="rounded-xl bg-white px-5 py-2.5 text-teal-900 shadow-sm transition hover:bg-teal-50"
              >
                Start guided story
              </Link>
              <Link
                href="/playground"
                className="rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                Score a member
              </Link>
              <Link
                href="/dashboard"
                className="rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                Explore dashboard
              </Link>
            </div>
          </div>
        </section>

        {/* How to use this site */}
        <section className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            How to use this site
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "1",
                title: "Read the story",
                body: "Four short chapters walk through what the audit found — no statistics background needed.",
                href: "/story",
                cta: "Open the story",
              },
              {
                step: "2",
                title: "Explore the numbers",
                body: "The dashboard's slice explorer lets you filter, compare against the whole book, and download any cut.",
                href: "/dashboard",
                cta: "Open the dashboard",
              },
              {
                step: "3",
                title: "Score a member",
                body: "Describe a hypothetical member and the production models score them live, with the guardrails explained.",
                href: "/playground",
                cta: "Open the playground",
              },
              {
                step: "4",
                title: "Ask the copilot",
                body: "Click the chat bubble on any page — it queries the real data, draws charts, and cites the audit.",
                href: "/chat",
                cta: "Open chat",
              },
            ].map((s) => (
              <Link
                key={s.step}
                href={s.href}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-teal-400/70 hover:bg-white hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-teal-700 text-[11px] font-bold text-white">
                      {s.step}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-800 transition-colors">
                      {s.title}
                    </h3>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{s.body}</p>
                </div>
                <span className="mt-3 text-[11px] font-semibold text-teal-700 group-hover:underline">
                  {s.cta} →
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* KPI Grid */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              The Portfolio at a Glance
            </h2>
            <span className="text-xs text-slate-400 font-medium">96,639 audited members</span>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <KpiCard
              label="Members"
              value={kpis ? kpis.members.toLocaleString() : "96,639"}
              sub="one row = one person's year"
            />
            <KpiCard
              label="Typical annual cost"
              value={kpis ? `$${kpis.annual_medical_cost.median.toLocaleString()}` : "$2,103"}
              sub={`half cost less; 9 in 10 cost under $${kpis ? kpis.annual_medical_cost.p90_threshold.toLocaleString() : "6,270"}`}
            />
            <KpiCard
              label="Costliest 10% of members"
              value={`${kpis?.spend_concentration.top_decile_pct ?? 33.53}%`}
              sub="of all spending — top 20% = half"
            />
            <KpiCard
              label="Cost inequality (Gini)"
              value={String(kpis?.spend_concentration.gini ?? 0.4538)}
              sub="0 would mean everyone costs the same"
            />
            <KpiCard
              label="High-risk share"
              value={`${kpis?.high_risk_share_pct ?? 37.99}%`}
              sub="flagged by simple clinical rules"
            />
            <KpiCard
              label="Loss ratio"
              value={`${kpis?.portfolio_loss_ratio ?? 5.183}x`}
              sub="circular by construction — the premium is a formula of cost"
              caution
            />
          </div>
        </section>

        {/* Hero Charts Grid */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-sm">
            <div className="mb-3">
              <h3 className="text-base font-bold text-slate-900">What actually drives cost</h3>
              <p className="text-xs text-slate-500">How much of the cost differences each factor explains</p>
            </div>
            {drivers ? (
              <PlotlyChart spec={drivers} height={360} />
            ) : (
              <div className="flex h-[360px] items-center justify-center text-xs text-slate-400 animate-pulse">
                Loading drivers chart…
              </div>
            )}
            <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
              Chronic conditions dominate (about 9% of all cost differences); demographics each explain less than 1%.
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-sm">
            <div className="mb-3">
              <h3 className="text-base font-bold text-slate-900">How concentrated the money is</h3>
              <p className="text-xs text-slate-500">Members lined up cheapest to costliest — watch the spend pile up</p>
            </div>
            {lorenz ? (
              <PlotlyChart spec={lorenz} height={360} />
            ) : (
              <div className="flex h-[360px] items-center justify-center text-xs text-slate-400 animate-pulse">
                Loading concentration chart…
              </div>
            )}
            <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
              The costliest 10% of members account for a third of all spending.
            </p>
          </div>
        </section>

        {/* Four Findings */}
        <section>
          <div className="mb-4 flex items-baseline justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Findings
              </h2>
              <p className="text-xs text-slate-500">Every number generated from the executed notebook and machine-verified</p>
            </div>
            <Link href="/story" className="text-xs font-semibold text-teal-700 hover:text-teal-800 hover:underline">
              Read the full story →
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FINDINGS.map((f) => (
              <Link
                key={f.n}
                href={`/story#chapter-${f.n}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-teal-400/80 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-cyan-700 text-xs font-bold text-white shadow-xs">
                      {f.n}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-800 transition-colors">
                      {f.title}
                    </h3>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">{f.body}</p>
                </div>
                <div className="mt-4 pt-2 border-t border-slate-100 text-[11px] font-semibold text-teal-700 group-hover:underline">
                  Explore chapter {f.n} →
                </div>
              </Link>
            ))}
          </div>
        </section>

        <footer className="pb-6 pt-4 text-center text-xs text-slate-400">
          Built by Gichogu Macharia · Next.js + CopilotKit + Agno · 96,639-member synthetic medical insurance portfolio
        </footer>
      </div>
    </AppShell>
  );
}
