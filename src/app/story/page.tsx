"use client";

import { useAgent, useCopilotChatConfiguration } from "@copilotkit/react-core/v2";
import { useEffect, useState } from "react";

import { AppShell } from "@/components/app-shell";
import { PlotlyChart } from "@/components/plotly-chart";
import { fetchChart, type ChartSpec } from "@/lib/charts";

const SUGGESTIONS = [
  { title: "Ch. 1 — The loss ratio", message: "Walk me through why pricing is arithmetic — what's the premium formula?" },
  { title: "Ch. 2 — Flat demography", message: "Show me the evidence that demography is inert in this portfolio." },
  { title: "Ch. 3 — Who needs care?", message: "Which conditions should care management target first, and what is that worth?" },
  { title: "Ch. 4 — Catastrophe cover", message: "What is the business case for selling catastrophe protection to young members?" },
];

type Chapter = {
  n: number;
  title: string;
  kicker: string;
  body: string[];
  charts: string[];
  ask: string;
};

const CHAPTERS: Chapter[] = [
  {
    n: 1,
    title: "Pricing is arithmetic",
    kicker: "Is the premium a price? — No, it's a formula",
    body: [
      "Question the business asked: did pricing cover risk? Evidence: premium correlates with eventual cost at 0.965, while the strongest clinical field reaches 0.30 — the ordering is backwards. Premium sorts into four straight lines, one per tier (Bronze 0.096 / Silver 0.120 / Gold 0.144 / Platinum 0.174), with no scatter by health. The implied formula annual_premium = 200 + 0.01×Deductible + tier_rate×Annual Medical Cost reproduces 99.997% of premiums to the cent (worst error 0.005, R² 1.000). No member attribute moves anyone off their tier line.",
      "Answer: premium is a contribution computed FROM cost, after cost is known — not a risk judgement. Loss-ratio analysis is circular here, pricing adequacy cannot be assessed, and every premium-derived field is barred from modelling. Every other chapter is therefore about cost, not price. [ACT / FIN]",
      "Ask the copilot to show the formula chart and explain why this dataset can never tell you whether pricing 'worked'.",
    ],
    charts: ["loss_ratio_by_tier"],
    ask: "Why is the loss ratio circular in this data?",
  },
  {
    n: 2,
    title: "Demography is inert",
    kicker: "Does who you are predict what you cost? — Barely",
    body: [
      "Question: can we price, reserve, or outreach by region, sex, income, education, plan? Evidence: eta-squared — share of cost variance between groups — is 0.008% for region, 0.001% for sex, 0.000% for income. 988 of 1,326 variable pairs sit under 0.05; classifying the 64 genuinely structural pairs, every one is clinical, utilisation, or family composition. A joint model proves it: four clinical/utilisation drivers explain ~19% of log cost alone; adding every demographic field moves R² by -0.000.",
      "Evidence of what doesn't happen: the Bronze/Silver/Gold/Platinum mix is roughly 30/40/20/10 in every age, sex, and region slice — sicker members don't buy richer cover, so there is no adverse selection to find. [UW]",
      "Answer: don't carve demographics into pricing or outreach. The fairness story is clean — no group is systematically worse off — and growth can chase any segment without bending the risk pool. [NET / ACT]",
    ],
    charts: ["region_exposure"],
    ask: "Show me the evidence that demography is inert.",
  },
  {
    n: 3,
    title: "Clinical burden rules",
    kicker: "Which fields actually move cost? — Four, then noise",
    body: [
      "Question: what should underwriting and care management watch? Evidence: the effect-size league — chronic-condition count 8.76%, smoking 2.61%, major procedure 2.16%, age cohort 1.55%. Everything else <1%. Conditions don't cluster (lift ≈1.00 across all 45 pairs), so multi-morbidity costs by addition, not compounding — six of ten conditions rise with age, but only hypertension's climb is steep. [ACT / CM]",
      "Risk translation: hospitalised in last 3 years lands in the costliest decile 25.0% of the time (2.5× base); 2+ chronic conditions 22.0%; current smoking 19.5%. These point at manageable illness, not identity. [CM]",
      "Answer and caveat: even the best renewal-legal model explains ~16.5–17% of an individual's cost; the rest is accident and luck — that's why pools exist. The models' job is to rank groups fairly, not fortune-tell a person. The ceiling on log cost is ~19%; our models live near it. [ACT]",
    ],
    charts: ["cost_drivers_eta2", "age_morbidity_gradient"],
    ask: "What drives medical cost, and how strong is each driver?",
  },
  {
    n: 4,
    title: "Money is concentrated",
    kicker: "Who pays, who costs, who to help?",
    body: [
      "Question: where is the money, and where is it affordable? Evidence: Lorenz — top decile 33.5% of spend, top two deciles 50.53% (Gini 0.4538). Frequency vs severity: members who claim often claim small — cost is driven by frequency. Utilisation (visits, admissions, procedures) climbs without reversals: the fields worth modelling, and the prior-history ones are knowable before the year starts. [CM / FIN]",
      "Where to aim: hypertension is the volume play (20.4% of book → 26.8% of spend); hospitalised-in-last-3-years is the precision play (9.0% → 14.9% of spend, 25.0% top-decile rate). Build both as separate interventions. A cheap governance win: 273 silent-risk undiagnosed diabetics (quadrant 2) — HbA1c ≥6.5% with no diagnosis flag. Affordability: premium is 3.96% of median income in Q1 vs 0.45% in Q5; catastrophic year (p99) is 29.0% of median income at 16-29 and 47.0% at 70+. [CM / PROD]",
      "Answer: reach a tenth to touch a third of spend, and sell catastrophe cover to the young on volatility — their expected cost is low, but their bad year is unaffordable and they already subsidise everyone else. [PROD / FIN]",
    ],
    charts: ["cost_concentration_lorenz", "care_management_targeting"],
    ask: "Who should we enroll in care management first?",
  },
];

function ChartCard({ id }: { id: string }) {
  const [spec, setSpec] = useState<ChartSpec | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchChart(id)
      .then(setSpec)
      .catch(() => setFailed(true));
  }, [id]);

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-sm">
      {spec ? (
        <PlotlyChart spec={spec} height={460} />
      ) : (
        <div className="flex h-[460px] items-center justify-center text-xs font-medium text-slate-400 animate-pulse">
          {failed ? "Chart unavailable" : "Loading chart…"}
        </div>
      )}
    </div>
  );
}

/** Fires the chapter's question into the shared thread and opens the popup
 *  in place — the chat lives in the agent toggle, not on another page. */
function AskCopilotButton({ ask }: { ask: string }) {
  const { agent } = useAgent({ agentId: "default" });
  const chatConfig = useCopilotChatConfiguration();

  const askCopilot = () => {
    agent.addMessage({
      id: crypto.randomUUID(),
      role: "user",
      content: ask,
    } as never);
    agent.runAgent({} as never).catch(() => {});
    chatConfig?.setModalOpen(true);
  };

  return (
    <button
      onClick={askCopilot}
      className="shrink-0 rounded-xl bg-teal-700 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white shadow-xs transition hover:bg-teal-800"
    >
      Ask the copilot →
    </button>
  );
}

export default function StoryPage() {
  return (
    <AppShell page="story" suggestions={SUGGESTIONS}>
      <div className="mx-auto max-w-[1500px] px-6 sm:px-10 lg:px-12 py-8 space-y-8">
        <header>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-teal-700">
            Executive Narrative
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Four Core Findings, In Sequence
          </h1>
          <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-600">
            The story of the audit in four chapters — each one gives you a finding, the
            evidence behind it, and what to do about it. No statistics background needed.
          </p>
        </header>

        {CHAPTERS.map((ch) => (
          <section
            key={ch.n}
            id={`chapter-${ch.n}`}
            className="scroll-mt-20 rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm transition-all duration-200 hover:shadow-md"
          >
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-cyan-700 text-sm font-bold text-white shadow-xs">
                {ch.n}
              </span>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  {ch.title}
                </h2>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {ch.kicker}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3.5">
              {ch.body.map((p, i) => (
                <p key={i} className="text-sm leading-relaxed text-slate-700">
                  {p}
                </p>
              ))}
            </div>

            <div className={`mt-6 grid gap-5 ${ch.charts.length > 1 ? "lg:grid-cols-2" : ""}`}>
              {ch.charts.map((cid) => (
                <ChartCard key={cid} id={cid} />
              ))}
            </div>

            <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-teal-200/80 bg-teal-50/50 p-4 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="text-base">💬</span>
                <span className="font-bold text-teal-900">Dig deeper:</span>
                <span className="text-teal-800 italic font-medium">“{ch.ask}”</span>
              </div>
              <AskCopilotButton ask={ch.ask} />
            </div>
          </section>
        ))}

        <footer className="pb-6 pt-4 text-center text-xs text-slate-400">
          Next step: read the full audited decision brief in the Report tab.
        </footer>
      </div>
    </AppShell>
  );
}
