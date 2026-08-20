"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { AppShell } from "@/components/app-shell";

const SUGGESTIONS = [
  { title: "The A–J findings", message: "Summarize the findings A through J from the business brief (04b)." },
  { title: "The care-management case", message: "From the business brief and modelling doc: what does the report recommend for care management, and what is the expected impact?" },
  { title: "What can't it say?", message: "What can this data NOT support? List the caveats from the exploration doc (Section J) and the modelling ceiling." },
  { title: "How the reports were made", message: "How were these six docs authored? Explain pagegen and what verify.py proves." },
];

type DocMeta = { id: string; label: string; subtitle: string };

const DOCS: DocMeta[] = [
  { id: "01_data_dictionary.md", label: "01 Dictionary", subtitle: "Column definitions & roles" },
  { id: "02_observation.md", label: "02 Observation", subtitle: "Raw-data audit (100k)" },
  { id: "03_cleaning.md", label: "03 Cleaning", subtitle: "100,000 → 96,639 trail" },
  { id: "04_exploration.md", label: "04 Exploration", subtitle: "Technical EDA — authoritative" },
  { id: "04b_business_findings.md", label: "04B Business", subtitle: "Decision brief (A–J)" },
  { id: "06_modelling.md", label: "06 Modelling", subtitle: "Renewal trio & SHAP" },
];

export default function ReportPage() {
  const [activeId, setActiveId] = useState<string>("04b_business_findings.md");
  const [markdown, setMarkdown] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setMarkdown(null);
    setFailed(false);
    fetch(`/reports/${activeId}`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.text();
      })
      .then((text) => setMarkdown(text.replaceAll("assets/", "/figures/")))
      .catch(() => setFailed(true));
  }, [activeId]);

  const activeMeta = DOCS.find((d) => d.id === activeId) ?? DOCS[4];

  return (
    <AppShell page="report" suggestions={SUGGESTIONS}>
      <div className="mx-auto max-w-5xl lg:max-w-6xl px-6 sm:px-10 lg:px-12 py-8 space-y-8">
        <header>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-teal-700">
            Reading room — 6 verified docs
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            The six verified documents
          </h1>
          <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-600">
            Generated from the executed analysis notebook — every number interpolated from a notebook
            output and machine-verified (<span className="font-mono text-xs">pagegen/verify.py</span>).
            Nothing is typed by hand. Where the data cannot answer, that is the answer.
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Start with <span className="font-semibold text-slate-700">04B Business</span> (the decision
            brief, questions A–J), then dive into{" "}
            <span className="font-semibold text-slate-700">04 Exploration</span> for the technical
            evidence and <span className="font-semibold text-slate-700">06 Modelling</span> for the
            renewal trio. Cross-links inside each doc resolve here; figures live under{" "}
            <span className="font-mono">/figures/</span>.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              href="/notebook"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              Read the source notebook
            </Link>
            <a
              href="/notebook.ipynb"
              download="medical-insurance-analysis.ipynb"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800"
            >
              Download notebook (.ipynb)
            </a>
          </div>
        </header>

        {/* Doc switcher */}
        <nav
          aria-label="Report documents"
          className="flex flex-wrap gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-2"
        >
          {DOCS.map((doc) => {
            const active = doc.id === activeId;
            return (
              <button
                key={doc.id}
                onClick={() => setActiveId(doc.id)}
                aria-current={active ? "page" : undefined}
                className={[
                  "rounded-xl px-3.5 py-2.5 text-left transition",
                  "border text-xs leading-tight",
                  active
                    ? "border-teal-600 bg-teal-700 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
                ].join(" ")}
              >
                <span className={["block font-bold", active ? "text-white" : "text-slate-900"].join(" ")}>
                  {doc.label}
                </span>
                <span className={["block text-[11px]", active ? "text-teal-100" : "text-slate-500"].join(" ")}>
                  {doc.subtitle}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
          <span>
            Viewing <span className="font-semibold text-slate-700">{activeMeta.label}</span>{" "}
            <span className="font-mono text-[11px] text-slate-400">/reports/{activeId}</span>
          </span>
        </div>

        <article className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-12 shadow-sm leading-relaxed">
          {markdown === null && !failed && (
            <div className="flex h-48 items-center justify-center text-xs font-medium text-slate-400 animate-pulse">
              <div className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
                Loading {activeMeta.label}…
              </div>
            </div>
          )}
          {failed && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-xs font-medium text-red-700">
              Could not load <span className="font-mono">/reports/{activeId}</span>.
            </div>
          )}
          {markdown !== null && (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ children }) => (
                  <h1 className="mt-10 mb-4 border-b border-slate-200/80 pb-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 first:mt-0">
                    {children}
                  </h1>
                ),
                h2: ({ children }) => (
                  <h2 className="mt-8 mb-3 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="mt-6 mb-2 text-base sm:text-lg font-bold text-slate-800">
                    {children}
                  </h3>
                ),
                p: ({ children }) => (
                  <p className="my-3.5 text-sm sm:text-base leading-relaxed text-slate-700">
                    {children}
                  </p>
                ),
                ul: ({ children }) => (
                  <ul className="my-4 list-disc space-y-2 pl-6 text-sm sm:text-base text-slate-700">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="my-4 list-decimal space-y-2 pl-6 text-sm sm:text-base text-slate-700">
                    {children}
                  </ol>
                ),
                blockquote: ({ children }) => (
                  <blockquote className="my-5 rounded-r-2xl border-l-4 border-teal-600 bg-teal-50/70 p-5 text-sm sm:text-base text-teal-950 font-medium leading-relaxed">
                    {children}
                  </blockquote>
                ),
                code: ({ children, className }) =>
                  className ? (
                    <code className="my-4 block overflow-x-auto rounded-2xl bg-slate-900 p-4 font-mono text-xs text-slate-200">
                      {children}
                    </code>
                  ) : (
                    <code className="rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-800">
                      {children}
                    </code>
                  ),
                table: ({ children }) => (
                  <div className="my-6 overflow-x-auto rounded-2xl border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200 text-xs sm:text-sm">
                      {children}
                    </table>
                  </div>
                ),
                thead: ({ children }) => (
                  <thead className="bg-slate-50">{children}</thead>
                ),
                th: ({ children }) => (
                  <th className="px-4 py-3 text-left font-bold text-slate-700">
                    {children}
                  </th>
                ),
                td: ({ children }) => (
                  <td className="px-4 py-3 text-slate-600 border-t border-slate-100">
                    {children}
                  </td>
                ),
                img: ({ src, alt }) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={typeof src === "string" ? src : ""}
                    alt={alt ?? ""}
                    className="my-6 w-full rounded-2xl border border-slate-200/90 shadow-sm"
                  />
                ),
                a: ({ href, children }) =>
                  href?.startsWith("http") ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-teal-700 hover:text-teal-800 hover:underline"
                    >
                      {children}
                    </a>
                  ) : href?.endsWith(".md") ? (
                    (() => {
                      const target = DOCS.find((d) => href === d.id || href.endsWith(d.id));
                      if (target) {
                        return (
                          <a
                            href="#"
                            onClick={(e) => {
                              e.preventDefault();
                              setActiveId(target.id);
                            }}
                            className="font-semibold text-teal-700 hover:text-teal-800 hover:underline cursor-pointer"
                          >
                            {children}
                          </a>
                        );
                      }
                      return <span className="font-medium text-slate-700">{children}</span>;
                    })()
                  ) : (
                    <span className="font-medium text-slate-700">{children}</span>
                  ),
                hr: () => <hr className="my-8 border-slate-200" />,
              }}
            >
              {markdown}
            </ReactMarkdown>
          )}
        </article>

        <p className="text-center text-xs text-slate-400">
          6 docs · every figure a notebook output (Plotly bdata) ·{" "}
          <span className="font-mono">pagegen/verify.py</span> proves no drift
        </p>
      </div>
    </AppShell>
  );
}
