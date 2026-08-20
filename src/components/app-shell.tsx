"use client";

import {
  CopilotChatConfigurationProvider,
  CopilotPopup,
  useAgentContext,
  useConfigureSuggestions,
  useCopilotKit,
  useDefaultRenderTool,
  useFrontendTool,
  useRenderTool,
} from "@copilotkit/react-core/v2";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { z } from "zod";

import { DefaultToolComponent } from "@/components/default-tool-ui";
import { PlotlyChart } from "@/components/plotly-chart";
import { ScoreCard } from "@/components/score-card";
import { CHART_CATALOG, parseToolResult, type ChartSpec } from "@/lib/charts";

const AGENT_ID = "default";
const THEME = "#0f766e";

/* ------------------------------------------------------------------ */
/* Page metadata                                                       */
/* ------------------------------------------------------------------ */

const PAGE_PATHS: Record<string, string> = {
  overview: "/",
  story: "/story",
  dashboard: "/dashboard",
  report: "/report",
  notebook: "/notebook",
  playground: "/playground",
  chat: "/chat",
};

/** One-line "what's on this page" so the agent can see where the user is. */
const PAGE_HINTS: Record<string, string> = {
  overview: "KPI summary, two headline charts, and the four findings with links",
  story: "four-chapter plain-language narrative with charts; anchors #chapter-1..4",
  dashboard: "embedded slice explorer (self-serve filters) plus all 11 curated charts",
  report: "the full business brief (generated, machine-verified markdown report)",
  notebook: "the source analysis notebook rendered cell by cell, with a .ipynb download",
  playground: "member scoring form plus five clickable model-explainer cards",
  chat: "the main chat workspace",
};

const NAV = [
  { id: "overview", href: "/", label: "Overview" },
  { id: "story", href: "/story", label: "Story" },
  { id: "dashboard", href: "/dashboard", label: "Dashboard" },
  { id: "report", href: "/report", label: "Report" },
  { id: "notebook", href: "/notebook", label: "Notebook" },
  { id: "playground", href: "/playground", label: "Playground" },
  { id: "chat", href: "/chat", label: "💬 Chat with Copilot" },
];

export type Suggestion = { title: string; message: string };

/* ------------------------------------------------------------------ */
/* Shell                                                               */
/* ------------------------------------------------------------------ */

export function AppShell({
  page,
  suggestions,
  children,
}: {
  page: string;
  suggestions: Suggestion[];
  children: React.ReactNode;
}) {
  const isChatPage = page === "chat";

  return (
    <CopilotChatConfigurationProvider agentId={AGENT_ID}>
      <div className="threadsLayout flex h-screen overflow-hidden bg-slate-50 text-slate-900">
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <TopNav />
          <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
        </div>
        <CopilotHooks page={page} suggestions={suggestions} />
        {!isChatPage && (
          <CopilotPopup
            width={520}
            height="72vh"
            labels={{
              modalHeaderTitle: "Medical Insurance Copilot",
              welcomeMessageText:
                "Ask about cost drivers, care management, member scoring, or any chart.",
              chatDisclaimerText: "",
            }}
            header={{ titleContent: PopupHeaderTitle }}
            welcomeScreen={{
              welcomeMessage: "cpk:text-sm cpk:sm:text-sm cpk:font-normal",
            }}
            input={{ showDisclaimer: false }}
          />
        )}
      </div>
    </CopilotChatConfigurationProvider>
  );
}

/** Popup header: title with the welcome line as a small subtitle beneath it. */
function PopupHeaderTitle({ children }: { children?: React.ReactNode }) {
  return (
    <div className="w-full text-center">
      <div className="text-sm font-semibold text-slate-900">{children}</div>
      <div className="mt-0.5 text-[11px] font-normal leading-snug text-slate-500">
        Answers computed live from the 96,639-member portfolio.
      </div>
    </div>
  );
}

function TopNav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 px-6 sm:px-10 lg:px-12 py-2.5 backdrop-blur-md shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-cyan-700 text-sm font-bold text-white shadow-sm transition-transform group-hover:scale-105">
            MI
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold leading-tight tracking-tight text-slate-900 group-hover:text-teal-700 transition-colors">
                Medical Insurance AI
              </span>
              <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Copilot
              </span>
            </div>
            <span className="block text-[11px] font-medium leading-tight text-slate-500">
              Gichogu Macharia — AI-Native Data Science Showcase
            </span>
          </div>
        </Link>
        <nav className="flex items-center gap-1 rounded-xl bg-slate-100/80 p-1">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                  active
                    ? "bg-white text-teal-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* CopilotKit hooks: tools, renderers, context, suggestions            */
/* ------------------------------------------------------------------ */

function CopilotHooks({
  page,
  suggestions,
}: {
  page: string;
  suggestions: Suggestion[];
}) {
  const router = useRouter();
  const { copilotkit } = useCopilotKit();
  const [notice, setNotice] = useState<string | null>(null);

  // One active run per thread is a platform rule; the chat and the playground
  // share the thread, so an overlapping send gets a 409. Surface that as a
  // gentle toast instead of a console error, and keep all copilot errors out
  // of the Next.js dev overlay (console.info, never console.error).
  useEffect(() => {
    if (!copilotkit) return;
    const sub = copilotkit.subscribe({
      onError: ({ code, error }: { code: string; error?: Error }) => {
        if (code === "agent_thread_locked") {
          setNotice(
            "The copilot is still answering your previous question — give it a few seconds, then resend.",
          );
        }
        console.info(`[copilot] ${code}:`, error?.message ?? error);
      },
    } as never);
    return () => sub.unsubscribe();
  }, [copilotkit]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 8000);
    return () => clearTimeout(t);
  }, [notice]);

  // Let the agent see where the user is and what that page contains.
  useAgentContext({
    description: "The user's current page in the site and what is on it",
    value: { currentPage: page, pageContent: PAGE_HINTS[page] ?? "" },
  });

  useConfigureSuggestions({ available: "always", suggestions });

  useFrontendTool({
    name: "navigate_to",
    parameters: z.object({
      page: z.enum(["overview", "story", "dashboard", "report", "playground", "chat"]),
      section: z.string().optional().default(""),
    }),
    handler: async ({ page, section }) => {
      const path = PAGE_PATHS[page] ?? "/";
      let hash = "";
      if (section) {
        hash =
          page === "story" && /^[1-4]$/.test(section)
            ? `#chapter-${section}`
            : page === "dashboard"
              ? `#chart-${section}`
              : `#${section}`;
      }
      router.push(path + hash);
      return `Navigated to ${page}${section ? ` (${section})` : ""}.`;
    },
  });

  // Curated + generated charts render as real Plotly charts in chat.
  useRenderTool(
    {
      name: "show_chart",
      parameters: z.object({ chart_id: z.string() }),
      render: ({ status, result, parameters }) => (
        <ChartToolView
          status={status}
          result={result}
          fallbackTitle={
            CHART_CATALOG.find((c) => c.id === parameters.chart_id)?.title
          }
        />
      ),
    },
    [],
  );
  useRenderTool(
    {
      name: "build_chart",
      parameters: z.object({
        metric: z.string(),
        group_by: z.string(),
        filters: z.string().optional(),
        title: z.string().optional(),
      }),
      render: ({ status, result }) => (
        <ChartToolView status={status} result={result} generated />
      ),
    },
    [],
  );

  // Live model scoring renders as a score card.
  useRenderTool(
    {
      name: "score_member",
      // The backend tool owns the real schema; the renderer only needs the result.
      parameters: z.object({}).passthrough(),
      render: ({ status, result }) => (
        <ScoreCard status={status} result={result} />
      ),
    },
    [],
  );

  // Everything else (SQL queries, report search, web search) shows the steps.
  useDefaultRenderTool(
    {
      render: (props) => <DefaultToolComponent themeColor={THEME} {...props} />,
    },
    [],
  );

  if (!notice) return null;
  return (
    <div className="fixed bottom-24 right-6 z-[70] flex max-w-sm items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 shadow-lg">
      <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-amber-500 animate-pulse" />
      <span>{notice}</span>
    </div>
  );
}

function ChartToolView({
  status,
  result,
  fallbackTitle,
  generated = false,
}: {
  status: string;
  result: unknown;
  fallbackTitle?: string;
  generated?: boolean;
}) {
  const [showSql, setShowSql] = useState(false);
  const spec = parseToolResult<ChartSpec & { error?: string }>(result);

  if (status === "executing" || status === "inProgress") {
    return (
      <div className="my-2.5 flex h-60 w-full max-w-full items-center justify-center rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-400 shadow-sm animate-pulse">
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
          Rendering chart analysis…
        </div>
      </div>
    );
  }
  if (!spec) return null;
  if (spec.error) {
    return (
      <div className="my-2.5 w-full max-w-full rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
        Chart error: {spec.error}
      </div>
    );
  }

  const title =
    (spec.layout?.title as { text?: string } | undefined)?.text ?? fallbackTitle;

  return (
    <figure className="my-2.5 w-full max-w-full overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
      <div className="p-2">
        <PlotlyChart spec={spec} height={280} />
      </div>
      <figcaption className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-3.5 py-2 text-[11px] text-slate-500">
        <span className="font-medium text-slate-700 truncate pr-2">{title}</span>
        {generated && spec._meta?.sql && (
          <button
            onClick={() => setShowSql(!showSql)}
            className="shrink-0 font-semibold text-teal-700 hover:text-teal-800 hover:underline"
          >
            {showSql ? "hide SQL" : "view SQL"}
          </button>
        )}
      </figcaption>
      {showSql && spec._meta?.sql && (
        <pre className="overflow-x-auto border-t border-slate-100 bg-slate-900 px-3.5 py-2 text-[10px] font-mono text-slate-200">
          {spec._meta.sql}
        </pre>
      )}
    </figure>
  );
}
