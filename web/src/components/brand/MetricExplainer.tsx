import { weeks } from "@/lib/format";

export const METRIC_TITLES = {
  status: "Critical, Watch, or Clear from burnout now, burnout in ~6 months, and wait vs the country cliff.",
  wait: "Elective wait — how many weeks planned (non-emergency) patients are waiting at this hospital.",
  burnout: "Staff strain score today. Forecast rises when vacancy stays above 7%.",
} as const;

const TERMS = [
  {
    term: "Wait",
    body: "Elective queue length in weeks — how long planned (non-emergency) patients are waiting.",
  },
  {
    term: "Wait cliff",
    body: "Top-quartile wait among hospitals in this country. At or above it, status can go Critical even without extreme burnout.",
  },
  {
    term: "Burnout",
    body: "Workforce strain score. Vacancy above 7% adds projected burnout over the next two quarters.",
  },
  {
    term: "Status",
    body: "Critical, Watch, or Clear from burnout now, the ~6-month forecast, and wait vs the cliff.",
  },
] as const;

export function MetricExplainer({ cliffWeeksValue }: { cliffWeeksValue?: number }) {
  return (
    <section
      aria-label="How to read this"
      className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          How to read this
        </h2>
        {cliffWeeksValue != null ? (
          <p className="text-xs text-slate-500">
            Cliff for this country:{" "}
            <span className="font-semibold text-slate-800">{weeks(cliffWeeksValue)}</span>
          </p>
        ) : null}
      </div>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2">
        {TERMS.map((item) => (
          <div key={item.term}>
            <dt className="text-sm font-semibold tracking-tight text-slate-900">{item.term}</dt>
            <dd className="mt-1 text-xs leading-relaxed text-slate-500">{item.body}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
