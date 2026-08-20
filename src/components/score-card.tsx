"use client";

import { useState } from "react";
import { parseToolResult } from "@/lib/charts";

export type ScoreResult = {
  expected_annual_cost: number;
  bad_year_p90_cost: number;
  high_cost_probability: number;
  flagged_for_care_management: boolean;
  operating_threshold: number;
  portfolio_context: { median_member_cost: number; p90_cost_threshold: number };
  inputs_given: Record<string, unknown>;
  assumed_inputs: string[];
  models_used: string[];
  guardrails: string;
  error?: string;
};

const money = (n: number) =>
  n.toLocaleString(undefined, { maximumFractionDigits: 0 });

export function ScoreCard({
  result,
  status,
}: {
  result: unknown;
  status: string;
}) {
  const [showAssumed, setShowAssumed] = useState(false);
  const data = parseToolResult<ScoreResult>(result);

  if (status === "executing" || status === "inProgress") {
    return (
      <div className="my-2.5 flex w-full max-w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500 shadow-sm">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
        Scoring member with the production models…
      </div>
    );
  }
  if (!data) return null;
  if (data.error) {
    return (
      <div className="my-2.5 w-full max-w-full rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
        Scoring failed: {data.error}
      </div>
    );
  }

  const pct = (data.high_cost_probability * 100).toFixed(1);
  const multiple =
    data.expected_annual_cost / (data.portfolio_context?.median_member_cost || 2103);

  return (
    <div className="my-2.5 w-full max-w-full overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-teal-700 to-cyan-800 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white">
        <span>Member score — renewal-legal</span>
        <span className="rounded bg-white/20 px-2 py-0.5 text-[10px] font-mono">
          3 models
        </span>
      </div>

      <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-3 sm:divide-y-0 sm:divide-x">
        <div className="p-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Expected annual cost
          </div>
          <div className="mt-1 text-xl font-bold tracking-tight text-slate-900">
            ${money(data.expected_annual_cost)}
          </div>
          <div className="mt-0.5 text-[11px] text-teal-700 font-medium">
            {multiple.toFixed(1)}x median member
          </div>
        </div>

        <div className="p-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Bad-year cost (p90)
          </div>
          <div className="mt-1 text-xl font-bold tracking-tight text-slate-900">
            ${money(data.bad_year_p90_cost)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            portfolio p90 = ${money(data.portfolio_context?.p90_cost_threshold || 6270)}
          </div>
        </div>

        <div className="p-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            High-cost probability
          </div>
          <div className="mt-1 text-xl font-bold tracking-tight text-slate-900">{pct}%</div>
          <span
            className={`mt-1 inline-block rounded-md px-2 py-0.5 text-[10px] font-semibold ${
              data.flagged_for_care_management
                ? "bg-amber-100 text-amber-800"
                : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {data.flagged_for_care_management
              ? `Care mgmt trigger (>= ${data.operating_threshold})`
              : "Below threshold"}
          </span>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-3">
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(data.inputs_given).map(([k, v]) => (
            <span
              key={k}
              className="rounded-md border border-teal-200/60 bg-teal-50/70 px-2 py-0.5 text-[10px] font-medium text-teal-800"
            >
              {k}: {String(v)}
            </span>
          ))}
        </div>
        {data.assumed_inputs && data.assumed_inputs.length > 0 && (
          <>
            <button
              onClick={() => setShowAssumed(!showAssumed)}
              className="mt-2 text-[10px] font-medium text-slate-500 hover:text-teal-700 transition-colors"
            >
              {showAssumed ? "▾" : "▸"} {data.assumed_inputs.length} inputs assumed at median/mode
            </button>
            {showAssumed && (
              <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                {data.assumed_inputs.join(", ")}
              </p>
            )}
          </>
        )}
        {data.guardrails && (
          <p className="mt-2 border-t border-slate-100 pt-2 text-[10px] leading-relaxed text-slate-400">
            {data.guardrails}
          </p>
        )}
      </div>
    </div>
  );
}
