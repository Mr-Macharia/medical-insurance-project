"use client";

import dynamic from "next/dynamic";
import React from "react";
import type { ChartSpec } from "@/lib/charts";

// plotly.js is huge and browser-only: load it on demand, never on the server.
// react-plotly.js/factory lets us bind the lean plotly.js-dist-min build (v3),
// which natively renders the binary `bdata` arrays in our chart specs.
const Plot = dynamic(
  async () => {
    const createPlotlyComponent = (await import("react-plotly.js/factory")).default;
    const Plotly = await import("plotly.js-dist-min");
    return createPlotlyComponent(Plotly as never);
  },
  {
    ssr: false,
    loading: () => (
      <div className="flex h-72 w-full items-center justify-center rounded-xl bg-slate-100/70 text-xs font-medium text-slate-400 animate-pulse">
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
          Loading chart…
        </div>
      </div>
    ),
  },
);

/**
 * plotly.js crashes ("axis scaling" / setScale) when a bar trace sits on a
 * log axis — bars are drawn from 0 and log(0) is -Infinity. The curated
 * cost_distribution spec uses log-x bars; fall back to linear for any such
 * axis (same data, same story, no crash). Also strip null-riddled ranges and
 * ensure automargin on axes.
 */
function sanitizeSpec(spec: ChartSpec): ChartSpec {
  const layout: Record<string, unknown> = { ...(spec.layout ?? {}) };
  const hasBars = (spec.data ?? []).some(
    (t) => (t as { type?: string }).type === "bar",
  );
  for (const key of Object.keys(layout)) {
    if (!/^[xyz]axis\d*$/.test(key)) continue;
    const ax = layout[key] as Record<string, unknown> | undefined;
    if (!ax || typeof ax !== "object") continue;
    
    // Always enable automargin for clean axis labels
    const updatedAx: Record<string, unknown> = { ...ax, automargin: true };

    if (ax.type === "log" && hasBars) {
      delete updatedAx.type;
      delete updatedAx.range;
    } else if (
      Array.isArray(ax.range) &&
      ax.range.some((v) => v === null || v === undefined)
    ) {
      delete updatedAx.range;
    }
    layout[key] = updatedAx;
  }
  return { ...spec, layout };
}

/** A broken chart must never take the page down with it. */
class ChartErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.warn("[PlotlyChart] render failed:", err);
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="flex h-72 w-full items-center justify-center rounded-xl bg-slate-50 border border-slate-200 px-6 text-center text-xs font-medium text-slate-500">
          This chart could not be rendered — ask the copilot for the numbers instead.
        </div>
      );
    }
    return this.props.children;
  }
}

export function PlotlyChart({
  spec,
  height = 340,
}: {
  spec: ChartSpec;
  height?: number;
}) {
  const clean = sanitizeSpec(spec);

  const cleanMargin = (clean.layout?.margin as { t?: number; b?: number; l?: number; r?: number }) || {};
  const cleanFont = (clean.layout?.font as Record<string, unknown>) || {};

  const mergedLayout = {
    ...clean.layout,
    autosize: true,
    height,
    font: {
      family: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
      color: "#334155",
      size: 11,
      ...cleanFont,
    },
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    margin: {
      t: cleanMargin.t ?? 50,
      b: cleanMargin.b ?? 50,
      l: Math.max(cleanMargin.l ?? 70, 75),
      r: cleanMargin.r ?? 25,
      pad: 4,
    },
  };

  return (
    <ChartErrorBoundary>
      <div className="relative w-full" style={{ height }}>
        <Plot
          data={clean.data as never}
          layout={mergedLayout as never}
          useResizeHandler
          style={{ width: "100%", height: "100%" }}
          config={{ displaylogo: false, responsive: true }}
        />
      </div>
    </ChartErrorBoundary>
  );
}
