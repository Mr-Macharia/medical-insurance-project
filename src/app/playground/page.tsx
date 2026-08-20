"use client";

import { useAgent, useCopilotChatConfiguration } from "@copilotkit/react-core/v2";
import { useEffect, useState } from "react";

import { AppShell } from "@/components/app-shell";
import { MODEL_PLAIN } from "@/lib/models";

const SUGGESTIONS = [
  { title: "Score a member", message: "Score a 52-year-old current smoker with hypertension and diabetes, BMI 31." },
  { title: "Compare two members", message: "Score two members: a 28-year-old non-smoker and a 61-year-old with COPD. Compare them." },
  { title: "Meet the models", message: "Which models do you have, what are their metrics, and what are they NOT for?" },
  { title: "Bad years", message: "What is a p90 bad-year cost and why does it matter for a young member?" },
];

const CONDITIONS = [
  "Hypertension",
  "Diabetes",
  "Asthma",
  "COPD",
  "Cardiovascular Disease",
  "Cancer History",
  "Kidney Disease",
  "Liver Disease",
  "Arthritis",
  "Mental Health Condition",
];

type ModelCard = {
  model_name: string;
  task: string;
  target: string;
  metrics: Record<string, number>;
  intended_use: string;
  not_for: string;
  renewal_legal: boolean;
  recommended_for: string;
  features?: string[];
  excluded_leaky?: string[];
  audit_notes?: string[] | null;
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-xs font-medium text-slate-800 transition focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20";

export default function PlaygroundPage() {
  const { agent } = useAgent({ agentId: "default" });
  const chatConfig = useCopilotChatConfiguration();
  const [cards, setCards] = useState<ModelCard[]>([]);
  const [sending, setSending] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ModelCard | null>(null);

  // The playground shares the chat thread: one active run at a time.
  const agentBusy = Boolean((agent as { isRunning?: boolean } | undefined)?.isRunning);
  const busy = sending || agentBusy;

  const [age, setAge] = useState("45");
  const [sex, setSex] = useState("");
  const [smoker, setSmoker] = useState("");
  const [conditions, setConditions] = useState<string[]>([]);
  const [bmi, setBmi] = useState("");
  const [income, setIncome] = useState("");
  const [region, setRegion] = useState("");
  const [tier, setTier] = useState("");
  const [plan, setPlan] = useState("");
  const [hosp, setHosp] = useState("");
  const [meds, setMeds] = useState("");

  useEffect(() => {
    fetch("/meta/models.json")
      .then((r) => r.json())
      .then((d) => setCards(d.models));
  }, []);

  const toggleCondition = (c: string) =>
    setConditions((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c],
    );

  const scoreMember = async () => {
    const parts = [`age ${age}`];
    if (sex) parts.push(`sex ${sex}`);
    if (smoker) parts.push(`smoker status ${smoker}`);
    if (conditions.length) parts.push(`diagnosed conditions: ${conditions.join(", ")}`);
    if (bmi) parts.push(`BMI ${bmi}`);
    if (income) parts.push(`annual income ${income}`);
    if (region) parts.push(`region ${region}`);
    if (tier) parts.push(`network tier ${tier}`);
    if (plan) parts.push(`plan type ${plan}`);
    if (hosp) parts.push(`${hosp} hospitalization(s) in the last 3 years`);
    if (meds) parts.push(`${meds} active medications`);

    const prompt = `Score this hypothetical member with the production models: ${parts.join("; ")}. Show me the score card and a one-line reading.`;
    setSending(true);
    setRunError(null);
    try {
      agent.addMessage({
        id: crypto.randomUUID(),
        role: "user",
        content: prompt,
      } as never);
      await agent.runAgent({} as never);
    } catch (err) {
      // Thread-lock collisions land here (a chat run was still in flight).
      // Anything else: keep it visible but non-fatal.
      const locked =
        err instanceof Error &&
        (err.name === "AgentThreadLockedError" || /is locked/i.test(err.message));
      setRunError(
        locked
          ? "The copilot is still answering your previous question — wait a few seconds and score again."
          : `Scoring failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      setSending(false);
    }
  };

  // Close the model modal on Escape.
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  // Model card -> shared thread: the copilot narrates the model card from the
  // audited registry. The answer streams into the popup, opened in place —
  // no navigation away from the playground.
  const askAboutModel = (modelName: string) => {
    const plain = MODEL_PLAIN[modelName];
    agent.addMessage({
      id: crypto.randomUUID(),
      role: "user",
      content:
        plain?.askPrompt ??
        `Tell me about the ${modelName} model — what is it for, how well does it perform, and what is it NOT for?`,
    } as never);
    agent.runAgent({} as never).catch(() => {});
    setSelected(null);
    chatConfig?.setModalOpen(true);
  };

  return (
    <AppShell page="playground" suggestions={SUGGESTIONS}>
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-12 py-8 space-y-8">
        <header>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-teal-700">
            Try the Models Live
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Score a Member, Live
          </h1>
          <p className="mt-2 max-w-4xl text-sm sm:text-base leading-relaxed text-slate-600">
            Describe a hypothetical member below — anything you leave blank is filled in with
            the typical value, and the score card tells you exactly what was assumed. The
            production models then run in Python and the copilot explains the result in plain
            language. Group-level estimates only — never for pricing a real person.
          </p>
        </header>

        {/* Form Container */}
        <section className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <Field label="Age (Years) *">
              <input className={inputCls} type="number" min={9} max={100} value={age} onChange={(e) => setAge(e.target.value)} />
            </Field>
            <Field label="Sex">
              <select className={inputCls} value={sex} onChange={(e) => setSex(e.target.value)}>
                <option value="">— assume median —</option>
                <option>Female</option>
                <option>Male</option>
                <option>Other</option>
              </select>
            </Field>
            <Field label="Smoker Status">
              <select className={inputCls} value={smoker} onChange={(e) => setSmoker(e.target.value)}>
                <option value="">— assume mode —</option>
                <option>Never</option>
                <option>Former</option>
                <option>Current</option>
              </select>
            </Field>
            <Field label="BMI (Body Mass Index)">
              <input className={inputCls} type="number" step="0.1" placeholder="27.0" value={bmi} onChange={(e) => setBmi(e.target.value)} />
            </Field>
            <Field label="Annual Income ($)">
              <input className={inputCls} type="number" placeholder="36,300" value={income} onChange={(e) => setIncome(e.target.value)} />
            </Field>
            <Field label="Kenya Region">
              <select className={inputCls} value={region} onChange={(e) => setRegion(e.target.value)}>
                <option value="">— assume mode —</option>
                {["South", "North", "East", "West", "Central"].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
            <Field label="Network Tier">
              <select className={inputCls} value={tier} onChange={(e) => setTier(e.target.value)}>
                <option value="">— assume mode —</option>
                {["Bronze", "Silver", "Gold", "Platinum"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
            <Field label="Plan Type">
              <select className={inputCls} value={plan} onChange={(e) => setPlan(e.target.value)}>
                <option value="">— assume mode —</option>
                {["PPO", "HMO", "EPO", "POS"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </Field>
            <Field label="Prior Hospitalizations (3y)">
              <input className={inputCls} type="number" min={0} max={3} placeholder="0" value={hosp} onChange={(e) => setHosp(e.target.value)} />
            </Field>
            <Field label="Active Prescription Meds">
              <input className={inputCls} type="number" min={0} max={11} placeholder="1" value={meds} onChange={(e) => setMeds(e.target.value)} />
            </Field>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <span className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Diagnosed Chronic Conditions ({conditions.length} selected)
            </span>
            <div className="flex flex-wrap gap-2">
              {CONDITIONS.map((c) => {
                const active = conditions.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleCondition(c)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 ${
                      active
                        ? "bg-teal-700 text-white shadow-xs"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {active ? `✓ ${c}` : `+ ${c}`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              onClick={scoreMember}
              disabled={busy || !age}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-700 to-cyan-800 px-7 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition hover:from-teal-800 hover:to-cyan-900 disabled:opacity-50"
            >
              {busy ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Running Models…
                </>
              ) : (
                "Score This Member →"
              )}
            </button>
            <span className="text-xs text-slate-400">
              Group-level statistical estimates only — not for individual underwriting.
            </span>
          </div>
          {runError && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
              {runError}
            </div>
          )}
        </section>

        {/* Model Cards Grid */}
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              The Five Production Models
            </h2>
            <p className="text-xs leading-relaxed text-slate-500">
              Click any card to understand what the model does, how well it performs,
              and what it must never be used for — in plain language.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((m) => (
              <div
                key={m.model_name}
                role="button"
                tabIndex={0}
                onClick={() => setSelected(m)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected(m);
                  }
                }}
                className="flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-mono text-xs font-bold text-slate-900">
                      {m.model_name}
                    </h3>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        m.renewal_legal
                          ? "bg-emerald-100/90 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {m.renewal_legal ? "Renewal-Legal" : "Recorded-Year Only"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {MODEL_PLAIN[m.model_name]?.headline ?? m.task}
                  </p>

                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {Object.entries(m.metrics).map(([k, v]) => (
                      <span
                        key={k}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] text-slate-700"
                      >
                        {k}: {typeof v === "number" ? v.toFixed(4) : String(v)}
                      </span>
                    ))}
                  </div>

                  <div className="mt-3.5 text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">Intended Use:</span> {m.intended_use}
                  </div>
                </div>

                <div className="mt-3">
                  <div className="rounded-xl bg-amber-50/80 p-2.5 text-[11px] text-amber-800 border border-amber-200/50">
                    <span className="font-bold">Not for:</span> {m.not_for}
                  </div>
                  <p className="mt-2.5 text-right text-[11px] font-semibold text-teal-700">
                    Click to understand this model →
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {selected && (
          <ModelModal
            model={selected}
            onClose={() => setSelected(null)}
            onAsk={() => askAboutModel(selected.model_name)}
          />
        )}
      </div>
    </AppShell>
  );
}

/* ------------------------------------------------------------------ */
/* Clickable model detail — plain-language, backed by the registry     */
/* ------------------------------------------------------------------ */

function ModelModal({
  model,
  onClose,
  onAsk,
}: {
  model: ModelCard;
  onClose: () => void;
  onAsk: () => void;
}) {
  const plain = MODEL_PLAIN[model.model_name];
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-mono text-sm font-bold text-slate-900">
              {model.model_name}
            </h3>
            <p className="mt-1 text-sm font-semibold text-teal-700">
              {plain?.headline ?? model.task}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                model.renewal_legal
                  ? "bg-emerald-100/90 text-emerald-800"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {model.renewal_legal ? "Renewal-Legal" : "Recorded-Year Only"}
            </span>
            <button
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg px-2 py-1 text-lg font-bold text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              ×
            </button>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-700">
          {plain?.whatItDoes ?? model.intended_use}
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/60 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              When to use it
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-emerald-900">
              {plain?.whenToUse ?? model.intended_use}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200/70 bg-amber-50/70 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              When NOT to use it
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-amber-900">
              {plain?.whenNotToUse ?? model.not_for}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            How well it performs — translated
          </p>
          <ul className="mt-2 space-y-2.5">
            {(plain?.metricsExplained ?? []).map((m) => (
              <li key={m.label} className="text-xs leading-relaxed text-slate-600">
                <span className="font-bold text-slate-900">{m.label}.</span>{" "}
                {m.explanation}
              </li>
            ))}
          </ul>
          <details className="mt-3">
            <summary className="cursor-pointer text-[11px] font-semibold text-slate-400 hover:text-slate-600">
              Raw audited metrics
            </summary>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {Object.entries(model.metrics).map(([k, v]) => (
                <span
                  key={k}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] text-slate-700"
                >
                  {k}: {typeof v === "number" ? v.toFixed(4) : String(v)}
                </span>
              ))}
            </div>
          </details>
        </div>

        <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
          <p>
            <span className="font-bold text-slate-800">What it reads:</span>{" "}
            {model.features?.length ?? "dozens of"} facts about each member.
            It is deliberately never shown anything that would be cheating —{" "}
            <span className="font-mono text-[11px]">
              {(model.excluded_leaky ?? []).join(", ")}
            </span>
            .
          </p>
          <p className="mt-2">
            <span className="font-bold text-slate-800">
              {model.renewal_legal ? "Why it's renewal-legal:" : "Why it's recorded-year only:"}
            </span>{" "}
            {plain?.renewalMeaning ?? model.recommended_for}
          </p>
        </div>

        {model.audit_notes && model.audit_notes.length > 0 && (
          <div className="mt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              What the audit flagged
            </p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-600">
              {model.audit_notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
          <button
            onClick={onAsk}
            className="rounded-xl bg-gradient-to-r from-teal-700 to-cyan-800 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition hover:from-teal-800 hover:to-cyan-900"
          >
            Ask the copilot about this model →
          </button>
          <span className="text-[11px] text-slate-400">
            The copilot answers from the audited model registry, live in chat.
          </span>
        </div>
      </div>
    </div>
  );
}
