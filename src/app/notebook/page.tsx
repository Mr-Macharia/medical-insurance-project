"use client";

import React, { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { AppShell } from "@/components/app-shell";

const SUGGESTIONS = [
  { title: "What does the notebook do?", message: "Walk me through the analysis notebook end to end — what each major section does." },
  { title: "Cleaning steps", message: "Which notebook cells do the cleaning that takes 100,000 rows down to 96,639?" },
  { title: "Modelling code", message: "Explain the modelling section of the notebook — the renewal trio and how SHAP is computed." },
  { title: "Reproduce it", message: "What would I need to run this notebook myself?" },
];

const NOTEBOOK_URL = "/notebook.ipynb";

type Output = {
  output_type: string;
  text?: string | string[];
  name?: string;
  ename?: string;
  evalue?: string;
  traceback?: string[];
  data?: Record<string, unknown>;
};

type Cell = {
  cell_type: "markdown" | "code" | "raw";
  source: string | string[];
  execution_count?: number | null;
  outputs?: Output[];
};

type Notebook = { cells: Cell[]; metadata?: Record<string, unknown> };

const joinSource = (source: string | string[]) =>
  Array.isArray(source) ? source.join("") : source ?? "";

const asText = (value: unknown) =>
  Array.isArray(value) ? value.join("") : typeof value === "string" ? value : "";

export default function NotebookPage() {
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(NOTEBOOK_URL)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((json: Notebook) => setNotebook(json))
      .catch(() => setFailed(true));
  }, []);

  const stats = useMemo(() => {
    const cells = notebook?.cells ?? [];
    return {
      total: cells.length,
      code: cells.filter((c) => c.cell_type === "code").length,
      markdown: cells.filter((c) => c.cell_type === "markdown").length,
    };
  }, [notebook]);

  return (
    <AppShell page="notebook" suggestions={SUGGESTIONS}>
      <div className="mx-auto max-w-5xl lg:max-w-6xl px-6 sm:px-10 lg:px-12 py-8 space-y-8">
        <header>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-teal-700">
            Source notebook
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            The analysis notebook
          </h1>
          <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-600">
            Every number in the six reports is interpolated from an output of this notebook. Read it
            here cell by cell, or download the <span className="font-mono text-xs">.ipynb</span> and
            run it yourself.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a
              href={NOTEBOOK_URL}
              download="medical-insurance-analysis.ipynb"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800"
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden>
                <path d="M10 2.5a.75.75 0 0 1 .75.75v7.19l2.22-2.22a.75.75 0 1 1 1.06 1.06l-3.5 3.5a.75.75 0 0 1-1.06 0l-3.5-3.5a.75.75 0 0 1 1.06-1.06l2.22 2.22V3.25A.75.75 0 0 1 10 2.5Z" />
                <path d="M3.5 12.75a.75.75 0 0 1 .75.75v1.5c0 .14.11.25.25.25h11a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 15.5 16.75h-11A1.75 1.75 0 0 1 2.75 15v-1.5a.75.75 0 0 1 .75-.75Z" />
              </svg>
              Download notebook (.ipynb)
            </a>
            <a
              href={NOTEBOOK_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              View raw JSON
            </a>
            {notebook && (
              <span className="text-xs text-slate-500">
                {stats.total} cells — {stats.code} code, {stats.markdown} markdown
              </span>
            )}
          </div>
        </header>

        {notebook === null && !failed && (
          <div className="flex h-48 items-center justify-center gap-2 text-xs font-medium text-slate-400 animate-pulse">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
            Loading notebook…
          </div>
        )}

        {failed && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-xs font-medium text-red-700">
            Could not load <span className="font-mono">{NOTEBOOK_URL}</span>.
          </div>
        )}

        {notebook && (
          <div className="space-y-4">
            {notebook.cells.map((cell, i) => (
              <NotebookCell key={i} cell={cell} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function NotebookCell({ cell }: { cell: Cell }) {
  const source = joinSource(cell.source);
  if (!source.trim() && !(cell.outputs ?? []).length) return null;

  if (cell.cell_type === "markdown") {
    return (
      <article className="rounded-3xl border border-slate-200/90 bg-white px-6 py-5 sm:px-10 sm:py-7 shadow-sm leading-relaxed">
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD_COMPONENTS}>
          {source.replaceAll("assets/", "/figures/")}
        </ReactMarkdown>
      </article>
    );
  }

  if (cell.cell_type === "raw") {
    return (
      <pre className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-600">
        {source}
      </pre>
    );
  }

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-slate-200/80 bg-slate-50/70 px-4 py-2 text-[11px] font-semibold text-slate-500">
        <span className="font-mono">In [{cell.execution_count ?? " "}]</span>
        <span className="text-slate-300">|</span>
        <span>Python</span>
      </div>
      <pre className="overflow-x-auto bg-slate-900 p-5 font-mono text-xs leading-relaxed text-slate-100">
        <code>{source}</code>
      </pre>
      {(cell.outputs ?? []).map((output, i) => (
        <CellOutput key={i} output={output} />
      ))}
    </section>
  );
}

function CellOutput({ output }: { output: Output }) {
  if (output.output_type === "error") {
    return (
      <pre className="overflow-x-auto border-t border-red-200 bg-red-50 p-4 font-mono text-[11px] text-red-700">
        {(output.traceback ?? [`${output.ename}: ${output.evalue}`])
          .join("\n")
          .replace(/\[[0-9;]*m/g, "")}
      </pre>
    );
  }

  if (output.output_type === "stream") {
    return (
      <pre className="overflow-x-auto border-t border-slate-200/80 bg-slate-50 p-4 font-mono text-[11px] text-slate-700">
        {asText(output.text)}
      </pre>
    );
  }

  const data = output.data ?? {};
  const png = data["image/png"];
  if (typeof png === "string") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`data:image/png;base64,${png.replace(/\s/g, "")}`}
        alt="Notebook output"
        className="w-full border-t border-slate-200/80 bg-white p-4"
      />
    );
  }

  const svg = asText(data["image/svg+xml"]);
  if (svg) {
    return (
      <div
        className="overflow-x-auto border-t border-slate-200/80 bg-white p-4"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    );
  }

  const html = asText(data["text/html"]);
  if (html) {
    return (
      <div
        className="notebook-html overflow-x-auto border-t border-slate-200/80 bg-white p-4 text-xs text-slate-700"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  const text = asText(data["text/plain"]);
  if (text) {
    return (
      <pre className="overflow-x-auto border-t border-slate-200/80 bg-slate-50 p-4 font-mono text-[11px] text-slate-700">
        {text}
      </pre>
    );
  }

  return null;
}

const MD_COMPONENTS = {
  h1: ({ children }: { children?: React.ReactNode }) => (
    <h1 className="mt-6 mb-3 border-b border-slate-200/80 pb-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children }: { children?: React.ReactNode }) => (
    <h2 className="mt-5 mb-2 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }: { children?: React.ReactNode }) => (
    <h3 className="mt-4 mb-2 text-base sm:text-lg font-bold text-slate-800 first:mt-0">{children}</h3>
  ),
  p: ({ children }: { children?: React.ReactNode }) => (
    <p className="my-3 text-sm sm:text-base leading-relaxed text-slate-700">{children}</p>
  ),
  ul: ({ children }: { children?: React.ReactNode }) => (
    <ul className="my-3 list-disc space-y-1.5 pl-6 text-sm sm:text-base text-slate-700">{children}</ul>
  ),
  ol: ({ children }: { children?: React.ReactNode }) => (
    <ol className="my-3 list-decimal space-y-1.5 pl-6 text-sm sm:text-base text-slate-700">{children}</ol>
  ),
  blockquote: ({ children }: { children?: React.ReactNode }) => (
    <blockquote className="my-4 rounded-r-2xl border-l-4 border-teal-600 bg-teal-50/70 p-4 text-sm sm:text-base text-teal-950 font-medium leading-relaxed">
      {children}
    </blockquote>
  ),
  code: ({ children, className }: { children?: React.ReactNode; className?: string }) =>
    className ? (
      <code className="my-3 block overflow-x-auto rounded-2xl bg-slate-900 p-4 font-mono text-xs text-slate-200">
        {children}
      </code>
    ) : (
      <code className="rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-800">
        {children}
      </code>
    ),
  table: ({ children }: { children?: React.ReactNode }) => (
    <div className="my-5 overflow-x-auto rounded-2xl border border-slate-200">
      <table className="min-w-full divide-y divide-slate-200 text-xs sm:text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }: { children?: React.ReactNode }) => (
    <thead className="bg-slate-50">{children}</thead>
  ),
  th: ({ children }: { children?: React.ReactNode }) => (
    <th className="px-4 py-3 text-left font-bold text-slate-700">{children}</th>
  ),
  td: ({ children }: { children?: React.ReactNode }) => (
    <td className="px-4 py-3 text-slate-600 border-t border-slate-100">{children}</td>
  ),
  img: ({ src, alt }: { src?: unknown; alt?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={typeof src === "string" ? src : ""}
      alt={alt ?? ""}
      className="my-5 w-full rounded-2xl border border-slate-200/90 shadow-sm"
    />
  ),
};
