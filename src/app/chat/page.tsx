"use client";

import {
  CopilotChat,
  useAgent,
} from "@copilotkit/react-core/v2";
import { useState } from "react";

import { AppShell } from "@/components/app-shell";

const SUGGESTIONS = [
  { title: "What drives cost?", message: "What actually drives medical costs in this book?" },
  { title: "The 5.18x mirage", message: "Walk me through why the 5.18x loss ratio is arithmetic rather than pricing inadequacy." },
  { title: "Who needs care first?", message: "Which member cohorts should we prioritize for care management to maximize cost reduction?" },
  { title: "Score a member", message: "Score a 52-year-old current smoker with hypertension and diabetes, BMI 31." },
];

type SchemaItem = { name: string; type: string; desc: string; ask?: string };

const MODEL_ASK = (name: string) =>
  `Tell me about the ${name} model — what is it for, how well does it perform, and what is it NOT for?`;

const DATASET_TABLES: { category: string; icon: string; items: SchemaItem[] }[] = [
  {
    category: "Clinical & Morbidity",
    icon: "🩺",
    items: [
      { name: "chronic_conditions_count", type: "INTEGER (0–6)", desc: "The single biggest cost driver (explains ~9%)" },
      { name: "smoker_status", type: "CATEGORICAL", desc: "Current smoking = 2.2x as likely to be in the costliest 10%" },
      { name: "had_major_procedure", type: "BINARY (0/1)", desc: "Major surgical or inpatient procedure this year" },
      { name: "hospitalizations_last_3y", type: "INTEGER (0–3)", desc: "3x as likely to land in the costliest 10%" },
      { name: "hba1c_level", type: "FLOAT", desc: "Revealed 273 undiagnosed diabetics hiding in lab results" },
      { name: "systolic_bp / diastolic_bp", type: "FLOAT", desc: "Revealed 1,657 members with undiagnosed high blood pressure" },
      { name: "bmi", type: "FLOAT (15–55)", desc: "Body Mass Index" },
    ],
  },
  {
    category: "Financials & Utilization",
    icon: "💵",
    items: [
      { name: "annual_medical_cost", type: "FLOAT ($)", desc: "The number we predict: typical member $2,103, average $3,033" },
      { name: "annual_premium", type: "FLOAT ($)", desc: "Reconstructed formula: 200 + 0.01*Deductible + rate*Cost" },
      { name: "network_tier", type: "CATEGORICAL", desc: "Bronze (0.096), Silver (0.120), Gold (0.144), Plat (0.174)" },
      { name: "deductible", type: "FLOAT ($)", desc: "What the member pays before cover kicks in" },
      { name: "out_of_pocket_max", type: "FLOAT ($)", desc: "The member's worst-case ceiling for the year" },
    ],
  },
  {
    category: "Demographics & Segment",
    icon: "👥",
    items: [
      { name: "age / age_cohort", type: "INTEGER / 10y", desc: "Matters, but far less than illness (1.55% of differences)" },
      { name: "sex", type: "CATEGORICAL", desc: "Female / Male / Other — explains essentially nothing (<0.01%)" },
      { name: "region", type: "CATEGORICAL", desc: "5 Kenya zones: South, North, East, West, Central" },
      { name: "income_quintile", type: "INTEGER (1–5)", desc: "Premium hits the poorest ~9x harder (3.96% vs 0.45% of income)" },
      { name: "urban_rural", type: "CATEGORICAL", desc: "Urban / Suburban / Rural" },
    ],
  },
  {
    category: "The Five Production Models",
    icon: "🤖",
    items: [
      { name: "costA_gamma", type: "Regression", desc: "Predicts a year's cost in money — recorded year", ask: MODEL_ASK("costA_gamma") },
      { name: "costA_renewal_gamma", type: "Regression", desc: "Same, but renewal-legal — pre-year facts only", ask: MODEL_ASK("costA_renewal_gamma") },
      { name: "riskB_calibrated", type: "Classification", desc: "Ranks members by chance of a top-10% cost year", ask: MODEL_ASK("riskB_calibrated") },
      { name: "riskB_renewal_calibrated", type: "Classification", desc: "Renewal-legal version of the risk ranker", ask: MODEL_ASK("riskB_renewal_calibrated") },
      { name: "costQ_p90", type: "Quantile regression", desc: "Estimates the once-in-a-decade bad year", ask: MODEL_ASK("costQ_p90") },
    ],
  },
];

const PRESET_QUERIES = [
  {
    title: "What drives cost?",
    query: "Show me what actually drives medical costs in this book and rank the effect sizes.",
  },
  {
    title: "The premium formula",
    query: "Explain why annual premium is an arithmetic formula of cost and why loss ratio is 5.18x.",
  },
  {
    title: "Who needs care first?",
    query: "Which conditions and clinical triggers should we enroll in care management first?",
  },
  {
    title: "The undiagnosed diabetics",
    query: "What did the data audit find regarding undiagnosed diabetics and clinical governance?",
  },
  {
    title: "How concentrated is spend?",
    query: "How concentrated is the spending in the top decile? Show me the Lorenz curve evidence.",
  },
];

export default function ChatPage() {
  const { agent } = useAgent({ agentId: "default" });
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"schema" | "queries">("schema");

  const sendQuery = async (text: string) => {
    agent.addMessage({
      id: crypto.randomUUID(),
      role: "user",
      content: text,
    } as never);
    await agent.runAgent({} as never);
  };

  const filteredTables = DATASET_TABLES.map((t) => ({
    ...t,
    items: t.items.filter(
      (i) =>
        i.name.toLowerCase().includes(search.toLowerCase()) ||
        i.desc.toLowerCase().includes(search.toLowerCase()) ||
        t.category.toLowerCase().includes(search.toLowerCase()),
    ),
  })).filter((t) => t.items.length > 0);

  return (
    <AppShell page="chat" suggestions={SUGGESTIONS}>
      <div className="flex h-[calc(100vh-61px)] w-full overflow-hidden bg-slate-50">
        {/* Left Explorer Sidebar */}
        <aside className="hidden w-80 shrink-0 flex-col border-r border-slate-200/90 bg-white lg:flex">
          {/* Header */}
          <div className="border-b border-slate-100 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700 text-sm">
                  🗄️
                </span>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Data Studio
                </h2>
              </div>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                96,639 Rows
              </span>
            </div>

            {/* Tab switch */}
            <div className="mt-3 flex rounded-lg bg-slate-100 p-1 text-xs">
              <button
                onClick={() => setActiveTab("schema")}
                className={`flex-1 rounded-md py-1 font-semibold transition ${
                  activeTab === "schema"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Schema Explorer
              </button>
              <button
                onClick={() => setActiveTab("queries")}
                className={`flex-1 rounded-md py-1 font-semibold transition ${
                  activeTab === "queries"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Starter Queries
              </button>
            </div>
          </div>

          {/* Tab Content */}
          <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-4">
            {activeTab === "schema" ? (
              <>
                {/* Search */}
                <div>
                  <input
                    type="text"
                    placeholder="Search 52 fields or models…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>

                {filteredTables.map((group) => (
                  <div key={group.category} className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <span>{group.icon}</span>
                      <span>{group.category}</span>
                    </div>
                    <div className="space-y-1 rounded-xl border border-slate-100 bg-slate-50/50 p-2">
                      {group.items.map((item) => (
                        <div
                          key={item.name}
                          onClick={() =>
                            sendQuery(
                              item.ask ??
                                `Tell me about the ${item.name} field and how it relates to members' medical costs.`,
                            )
                          }
                          className="group cursor-pointer rounded-lg p-2 transition hover:bg-white hover:shadow-xs"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-xs font-semibold text-slate-800 group-hover:text-teal-700">
                              {item.name}
                            </span>
                            <span className="text-[9px] font-mono text-slate-400">
                              {item.type}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10px] text-slate-500 line-clamp-1">
                            {item.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <div className="space-y-2">
                <p className="text-[11px] text-slate-500 font-medium">
                  Click any query below to run a live analysis:
                </p>
                {PRESET_QUERIES.map((q) => (
                  <button
                    key={q.title}
                    onClick={() => sendQuery(q.query)}
                    className="w-full rounded-xl border border-slate-200/90 bg-white p-3 text-left transition-all hover:border-teal-400 hover:shadow-xs group"
                  >
                    <div className="text-xs font-bold text-slate-900 group-hover:text-teal-800">
                      ⚡ {q.title}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                      {q.query}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Footer info */}
          <div className="border-t border-slate-100 p-3 bg-slate-50/60 text-[10px] text-slate-400 flex items-center justify-between">
            <span>Engine: Agno + Python</span>
            <span>Audit: 116/116 Passed</span>
          </div>
        </aside>

        {/* Center Main Chat Workspace */}
        <section className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white">
          {/* Top Bar inside Chat */}
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-3 bg-slate-50/40">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-slate-900">
                  Chat with Your Insurance Portfolio
                </h1>
                <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700">
                  Live Analytics Agent
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Ask anything in plain English — the copilot queries the real data, draws charts, and scores members live.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Copilot Ready
              </span>
            </div>
          </div>

          {/* Embedded Full CopilotChat */}
          <div className="min-h-0 flex-1 overflow-hidden p-2 sm:p-4 lg:p-6">
            <div className="h-full w-full max-w-6xl mx-auto rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden bg-white">
              <CopilotChat
                labels={{
                  modalHeaderTitle: "Medical Insurance Copilot",
                  welcomeMessageText:
                    "Ask about cost drivers, care management, member scoring, or any chart — I'll answer from the live data.",
                  chatDisclaimerText: "",
                }}
                welcomeScreen={{
                  welcomeMessage: "cpk:text-sm cpk:sm:text-sm cpk:font-normal",
                }}
                input={{ showDisclaimer: false }}
              />
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
