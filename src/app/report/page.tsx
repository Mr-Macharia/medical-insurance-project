"use client";

import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { AppShell } from "@/components/app-shell";

const SUGGESTIONS = [
  { title: "The 10 decisions", message: "Summarize the 10 numbered decisions from the business brief." },
  { title: "The care-management case", message: "What does the report recommend for care management, and what is the expected impact?" },
  { title: "What can't it say?", message: "What can this data NOT support? List the caveats from the report." },
  { title: "Undiagnosed diabetics", message: "Tell me about the undiagnosed diabetic cohort finding." },
];

export default function ReportPage() {
  const [markdown, setMarkdown] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch("/reports/04_eda_business.md")
      .then((r) => r.text())
      .then((text) =>
        setMarkdown(text.replaceAll("reports/figures/", "/figures/")),
      )
      .catch(() => setFailed(true));
  }, []);

  return (
    <AppShell page="report" suggestions={SUGGESTIONS}>
      <div className="mx-auto max-w-5xl lg:max-w-6xl px-6 sm:px-10 lg:px-12 py-8 space-y-8">
        <header>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-teal-700">
            Decision Document
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Business Findings &amp; Decision Brief
          </h1>
          <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-600">
            The complete audited business brief — all figures and assertions cross-checked
            against the 116-claim statistical audit suite.
          </p>
        </header>

        <article className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-12 shadow-sm leading-relaxed">
          {markdown === null && !failed && (
            <div className="flex h-48 items-center justify-center text-xs font-medium text-slate-400 animate-pulse">
              <div className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
                Loading decision report…
              </div>
            </div>
          )}
          {failed && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-xs font-medium text-red-700">
              Could not load the report from /reports/04_eda_business.md.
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
      </div>
    </AppShell>
  );
}
