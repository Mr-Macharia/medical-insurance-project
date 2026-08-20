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
    kicker: "The loss ratio is not what it looks like",
    body: [
      "Before any insight, the audit asked a prior question: what can this data honestly support? The answer reshaped the project. It turns out the premium members pay is not a real, human-set price — it is a formula reconstructed from their medical costs: 200 + 0.01 x Deductible + tier rate x Annual Medical Cost, with tier rates of 0.096 / 0.120 / 0.144 / 0.174 running from Bronze to Platinum.",
      "Why does that matter so much? The loss ratio — claims paid divided by premiums collected — is usually the first number an insurer checks. Ours reads 5.18x, as if the book pays out more than five dollars for every dollar it takes in. That would normally mean the pricing team failed catastrophically. But here it can't mean that: the premium formula reproduces 99.997% of all 96,639 premiums to the cent (worst error: half a cent), so the ratio is simply what that formula produces. It is arithmetic, not a verdict.",
      "The practical consequence: every question about pricing adequacy is permanently off the table — there is no real price to critique. What remains genuinely real, and therefore worth managing, is the cost side: illness, use of care, and age. That is where the next three chapters go.",
    ],
    charts: ["loss_ratio_by_tier"],
    ask: "Why can't we trust the 5.18x loss ratio?",
  },
  {
    n: 2,
    title: "Demography is inert",
    kicker: "1,326 pairs of variables were checked — almost nothing moves",
    body: [
      "Every field was tested against every other field: 52 fields, 1,326 pairs, each checked with the right statistical test for its type. Once you remove pairs that are circular by definition (like cost versus the premium computed from it), only 4.8% show any genuine structure — and every one of those is about illness, use of care, or family composition.",
      "Region, city vs countryside, sex, education, marital status, household size, income, employment: each explains less than 1% of the differences in members' costs. Plan buying is just as flat — the Bronze / Silver / Gold / Platinum mix is roughly 30/40/20/10 in every slice of the book. In plain terms: do sicker people deliberately buy richer cover? If they did, the richer tiers would skew older and sicker. They don't. There is no hidden adverse selection to find here.",
      "What that buys the business: pricing and outreach don't need to be carved up by demographics, the fairness story is clean because no group is systematically worse off, and growth teams can chase any region or segment without worrying about what it does to the risk pool.",
    ],
    charts: ["region_exposure"],
    ask: "Show me the evidence that demography is inert.",
  },
  {
    n: 3,
    title: "Clinical burden rules",
    kicker: "Three variables carry almost all the explainable cost",
    body: [
      "Line up everything that could explain cost and the league table is unambiguous: the number of chronic conditions explains 8.76% of all cost differences, smoking status 2.61%, having had a major procedure 2.16%, age 1.55%. Everything else scores below 1% — background noise. Age still matters, but mostly because older members carry more conditions, not because of the number of birthdays itself.",
      "Put in terms of risk: a member who was hospitalized recently is 3 times as likely to land among the year's costliest 10% of members; two or more chronic conditions makes it 2.53 times; current smoking 2.17 times. These are the signals a care-management team can actually act on — they point at real, manageable illness rather than at who a person is.",
      "One honest caveat the models live with: even the best model here explains only about 17% of an individual member's cost. The rest is accident, rare disease, and luck — things no dataset captures. That isn't a broken model; it's why insurance pools exist at all. The models' job is to rank groups of members fairly and find where help is cheapest to give — not to fortune-tell any single person.",
    ],
    charts: ["cost_drivers_eta2", "age_morbidity_gradient"],
    ask: "What drives medical cost, and how strong is each driver?",
  },
  {
    n: 4,
    title: "Money is concentrated",
    kicker: "A tenth of the book is a third of the spend",
    body: [
      "The costliest 10% of members account for 33.5% of all spending; the costliest 20% account for about half. (On the standard inequality scale, the book scores 0.454 — far from “everyone costs the same”.) This is unusually good news for intervention: a care-management programme that reaches roughly a tenth of the membership touches a third of the money.",
      "Where to aim first? Weighing how common a condition is against what its members cost, hypertension leads (20.4% of members, 26.8% of all spend), then mental health (17.5% of spend) and arthritis (14.6%). The single strongest alarm bell is a recent hospitalization — 8,666 members carry one, they account for 14.9% of all spend, and one in four of them lands among the costliest 10%.",
      "The audit also surfaced two cheap clinical-governance wins hiding in lab results: 273 members with diabetes and 1,657 with high blood pressure whose results say so but whose records never caught up — cheap to find, cheap to fix. And one product idea falls out of the numbers: in the worst 1% of years, a young member's bills reach about 29% of their annual income (nearly half a year's income at 70+). That is the business case for catastrophe protection, aimed precisely at the young members who currently subsidize everyone else.",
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
