import { weeks } from "@/lib/format";
import { cn } from "@/lib/utils";

export const METRIC_TITLES = {
  status: "Critical, Watch, or Clear from burnout now, burnout in ~6 months, and wait vs the country cliff.",
  wait: "Elective wait — how many weeks planned (non-emergency) patients are waiting at this hospital.",
  burnout: "Staff strain score today. Forecast rises when vacancy stays above 7%.",
} as const;

function WaitIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden className={className}>
      <circle cx="16" cy="16" r="12" stroke="currentColor" strokeWidth="2" opacity="0.25" />
      <path
        d="M16 8v8l5 3"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CliffIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden className={className}>
      <path
        d="M4 24h8l4-10 4 6h8"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M22 8v4M22 4v1" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
      <circle cx="22" cy="14" r="1.5" fill="currentColor" />
    </svg>
  );
}

function BurnoutIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden className={className}>
      <path
        d="M16 26c5 0 8-3.5 8-8 0-4.5-3.5-7-5.5-9.5C17.5 7 16.5 5.5 16 4c-.5 1.5-1.5 3-2.5 4.5C11.5 11 8 13.5 8 18c0 4.5 3 8 8 8Z"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinejoin="round"
      />
      <path
        d="M16 22c2.2 0 3.5-1.4 3.5-3.2 0-1.6-1.2-2.6-2-3.5-.4.6-.9 1.2-1.5 1.8-.6-.6-1.1-1.2-1.5-1.8-.8.9-2 1.9-2 3.5 0 1.8 1.3 3.2 3.5 3.2Z"
        fill="currentColor"
        opacity="0.35"
      />
    </svg>
  );
}

function StatusIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden className={className}>
      <circle cx="8" cy="16" r="4" fill="#D02125" />
      <circle cx="16" cy="16" r="4" fill="#B45309" />
      <circle cx="24" cy="16" r="4" fill="#157A4B" />
    </svg>
  );
}

const TERMS = [
  {
    term: "Wait",
    plain: "How long patients wait for planned care — surgery, clinics, and other non-emergencies — measured in weeks.",
    Icon: WaitIcon,
    tone: "teal" as const,
    graphic: "wait" as const,
  },
  {
    term: "Wait cliff",
    plain: "The danger line for this country. Hospitals at or past it are overloaded — status can flip to Critical even if burnout is not extreme yet.",
    Icon: CliffIcon,
    tone: "amber" as const,
    graphic: "cliff" as const,
  },
  {
    term: "Burnout",
    plain: "Staff strain from 0 to 100. Higher means tired teams, more gaps, and worse pressure about six months out.",
    Icon: BurnoutIcon,
    tone: "rose" as const,
    graphic: "burnout" as const,
  },
  {
    term: "Status",
    plain: "One label for the whole picture: Critical needs action now, Watch means keep close, Clear is holding steady.",
    Icon: StatusIcon,
    tone: "slate" as const,
    graphic: "status" as const,
  },
] as const;

const TONE_BOX: Record<(typeof TERMS)[number]["tone"], string> = {
  teal: "bg-[#E7F4F2] text-[#0F8A7A]",
  amber: "bg-amber-50 text-[#B45309]",
  rose: "bg-red-50 text-[#D02125]",
  slate: "bg-slate-100 text-slate-700",
};

function TermGraphic({
  kind,
  cliffWeeksValue,
}: {
  kind: (typeof TERMS)[number]["graphic"];
  cliffWeeksValue?: number;
}) {
  if (kind === "wait") {
    return (
      <div className="mt-3 space-y-1.5" aria-hidden>
        <div className="flex h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="w-[42%] rounded-full bg-[#0F8A7A]/70" />
        </div>
        <div className="flex justify-between text-[10px] font-medium text-slate-400">
          <span>Shorter</span>
          <span>Longer queue</span>
        </div>
      </div>
    );
  }
  if (kind === "cliff") {
    return (
      <div className="mt-3 space-y-1.5" aria-hidden>
        <div className="relative h-2 rounded-full bg-slate-100">
          <div className="absolute inset-y-0 left-0 w-[72%] rounded-full bg-amber-200/80" />
          <div className="absolute inset-y-[-3px] left-[72%] w-0.5 rounded-full bg-[#B45309]" />
        </div>
        <div className="flex justify-between text-[10px] font-medium text-slate-400">
          <span>Safer waits</span>
          <span className="text-[#B45309]">
            Cliff{cliffWeeksValue != null ? ` · ${weeks(cliffWeeksValue)}` : ""}
          </span>
        </div>
      </div>
    );
  }
  if (kind === "burnout") {
    return (
      <div className="mt-3 space-y-1.5" aria-hidden>
        <div className="flex h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="w-[30%] bg-emerald-300/80" />
          <div className="w-[35%] bg-amber-300/90" />
          <div className="w-[35%] bg-[#D02125]/80" />
        </div>
        <div className="flex justify-between text-[10px] font-medium text-slate-400">
          <span>0 calm</span>
          <span>100 extreme</span>
        </div>
      </div>
    );
  }
  return (
    <div className="mt-3 flex flex-wrap gap-1.5" aria-hidden>
      <span className="inline-flex items-center gap-1 rounded-full border border-red-100 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-[#D02125]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#D02125]" />
        Critical
      </span>
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-100 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#B45309]" />
        Watch
      </span>
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-100 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#157A4B]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#157A4B]" />
        Clear
      </span>
    </div>
  );
}

export function MetricExplainer({ cliffWeeksValue }: { cliffWeeksValue?: number }) {
  return (
    <section aria-label="How to read this" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-slate-900">How to read this</h2>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Four signals. Same story: where pressure is building across the network.
          </p>
        </div>
        {cliffWeeksValue != null ? (
          <p className="inline-flex items-center gap-2 rounded-full border border-amber-100 bg-amber-50 px-3 py-1.5 text-xs font-medium text-[#92400E]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B45309]" aria-hidden />
            Country cliff{" "}
            <span className="font-bold text-slate-900">{weeks(cliffWeeksValue)}</span>
          </p>
        ) : null}
      </div>

      <dl className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        {TERMS.map((item) => (
          <div
            key={item.term}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
          >
            <dt className="flex items-center gap-2.5">
              <span
                className={cn(
                  "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                  TONE_BOX[item.tone],
                )}
              >
                <item.Icon className="h-5 w-5" />
              </span>
              <span className="text-sm font-semibold tracking-tight text-slate-900">{item.term}</span>
            </dt>
            <dd className="mt-3 text-sm leading-relaxed text-slate-600">{item.plain}</dd>
            <TermGraphic kind={item.graphic} cliffWeeksValue={cliffWeeksValue} />
          </div>
        ))}
      </dl>
    </section>
  );
}
