"use client";

export function KpiCard({
  label,
  value,
  sub,
  caution = false,
  trend,
}: {
  label: string;
  value: string;
  sub?: string;
  caution?: boolean;
  trend?: string;
}) {
  return (
    <div
      className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        caution
          ? "border-amber-200/80 bg-gradient-to-b from-amber-50/40 to-white hover:border-amber-300"
          : "border-slate-200/90 bg-white hover:border-teal-300/80"
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </span>
          {caution ? (
            <span className="rounded-md bg-amber-100/80 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
              Audit Caveat
            </span>
          ) : trend ? (
            <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700">
              {trend}
            </span>
          ) : null}
        </div>
        <div className="mt-2 text-xl font-bold tracking-tight text-slate-900 xl:text-2xl">
          {value}
        </div>
      </div>
      {sub && (
        <div
          className={`mt-2 border-t pt-2 text-[11px] leading-snug ${
            caution
              ? "border-amber-100 text-amber-700"
              : "border-slate-100 text-slate-500"
          }`}
        >
          {sub}
        </div>
      )}
    </div>
  );
}
