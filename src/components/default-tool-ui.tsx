import { useState } from "react";

export type BackendToolsProps = {
  name: string;
  parameters: unknown;
  status: "inProgress" | "executing" | "complete";
  result: string | undefined;
  themeColor: string;
};

export function DefaultToolComponent({
  name,
  parameters,
  status,
  result,
}: BackendToolsProps) {
  const [showArgs, setShowArgs] = useState(false);
  const [showResult, setShowResult] = useState(false);

  const getStatusBadge = () => {
    switch (status) {
      case "executing":
      case "inProgress":
        return (
          <span className="flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700">
            <svg className="h-3 w-3 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            executing
          </span>
        );
      case "complete":
        return (
          <span className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
            <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
            completed
          </span>
        );
      default:
        return (
          <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="my-2.5 w-full max-w-full rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-teal-50 text-xs text-teal-700">
            ⚙️
          </span>
          <h3 className="font-mono text-xs font-semibold text-slate-800">
            {name}
          </h3>
        </div>
        {getStatusBadge()}
      </div>

      {/* Arguments */}
      {!!parameters &&
        typeof parameters === "object" &&
        Object.keys(parameters as Record<string, unknown>).length > 0 && (
          <div className="mt-2.5">
            <button
              onClick={() => setShowArgs(!showArgs)}
              className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 hover:text-teal-700 transition-colors"
            >
              <svg
                className={`h-3 w-3 transition-transform ${showArgs ? "rotate-90" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
              Input parameters
            </button>
            {showArgs && (
              <div className="mt-1.5 space-y-1 rounded-lg border border-slate-100 bg-slate-50 p-2 text-[11px]">
                {Object.entries(parameters as Record<string, unknown>).map(([key, value]) => (
                  <div key={key} className="flex gap-2">
                    <span className="font-medium text-slate-500">{key}:</span>
                    <span className="font-mono text-slate-800 break-all">
                      {JSON.stringify(value)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      {/* Result */}
      {result && (
        <div className="mt-2">
          <button
            onClick={() => setShowResult(!showResult)}
            className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 hover:text-teal-700 transition-colors"
          >
            <svg
              className={`h-3 w-3 transition-transform ${showResult ? "rotate-90" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            Execution output
          </button>
          {showResult && (
            <div className="mt-1.5 max-h-48 overflow-y-auto rounded-lg border border-slate-100 bg-slate-900 p-2.5 text-[11px]">
              <pre className="font-mono whitespace-pre-wrap break-words text-slate-200">
                {typeof result === "string" ? result : JSON.stringify(result, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
