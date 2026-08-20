"use client";

import { useEffect, useState } from "react";

import { AppShell } from "@/components/app-shell";
import { PlotlyChart } from "@/components/plotly-chart";
import { CHART_CATALOG, fetchChart, type ChartSpec } from "@/lib/charts";

const SUGGESTIONS = [
  { title: "Try a filtered cut", message: "Build me a chart of mean cost by age group for current smokers only." },
  { title: "Who costs the most?", message: "How concentrated is cost in this portfolio? Show me the evidence." },
  { title: "Who funds whom?", message: "Explain the cross-subsidy heatmap — who subsidizes whom?" },
  { title: "Can members afford it?", message: "Is the premium affordable? Show me the burden by income quintile." },
];

// Gradio slice explorer, served by the agent process (same FastAPI app).
const EXPLORER_URL =
  process.env.NEXT_PUBLIC_EXPLORER_URL ?? "http://localhost:8000/gradio";

function ChartGridCard({ id, title, insight }: { id: string; title: string; insight: string }) {
  const [spec, setSpec] = useState<ChartSpec | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchChart(id)
      .then(setSpec)
      .catch(() => setFailed(true));
  }, [id]);

  return (
    <div
      id={`chart-${id}`}
      className="scroll-mt-20 flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="mb-3">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      </div>
      <div className="min-h-[340px] w-full">
        {spec ? (
          <PlotlyChart spec={spec} height={340} />
        ) : (
          <div className="flex h-[340px] items-center justify-center text-xs font-medium text-slate-400 animate-pulse">
            {failed ? "Chart unavailable" : "Loading chart…"}
          </div>
        )}
      </div>
      <div className="mt-3 border-t border-slate-100 px-1 pt-2.5">
        <p className="text-xs leading-relaxed text-slate-500">{insight}</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AppShell page="dashboard" suggestions={SUGGESTIONS}>
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-12 py-8 space-y-8">
        <header>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-teal-700">
            Interactive Exploration
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Explore the Portfolio Yourself
          </h1>
          <p className="mt-2 max-w-4xl text-sm sm:text-base leading-relaxed text-slate-600">
            Everything on this page comes from the real numbers behind this project — all
            96,639 members. The explorer below lets you filter, compare, and download any
            cut of the data yourself. Underneath sit the 11 audited charts the whole
            story is built on — and the copilot can narrate any of them in chat.
          </p>
        </header>

        {/* Interactive Explorer — Gradio app mounted inside the agent's
            FastAPI server; every change re-queries DuckDB in Python. */}
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Slice Explorer — ask your own questions
            </h2>
            <p className="text-xs leading-relaxed text-slate-500">
              Filter by any combination of traits, switch chart styles, and compare any
              group against the whole book. Every change is recomputed live from the
              data by Python — no AI guesses here. Your recent views are remembered,
              even if you reload the page.
            </p>
          </div>
          <iframe
            src={EXPLORER_URL}
            title="Interactive slice explorer"
            className="h-[1080px] w-full rounded-2xl border border-slate-200/90 bg-white shadow-sm"
          />
        </section>

        {/* Charts Grid — whole-book audited figures */}
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              The 11 Audited Figures
            </h2>
            <p className="text-xs leading-relaxed text-slate-500">
              Every chart below was produced by the analysis pipeline and cross-checked
              in the statistical audit — these are the numbers the whole story is built on.
            </p>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {CHART_CATALOG.map((c) => (
              <ChartGridCard key={c.id} id={c.id} title={c.title} insight={c.insight} />
            ))}
          </div>
        </section>

        <footer className="pb-6 pt-4 text-center text-xs text-slate-400">
          11 audited figures from the analysis pipeline · ask the copilot for any custom cut in chat
        </footer>
      </div>
    </AppShell>
  );
}
