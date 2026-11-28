"use client";

import { useAssumptions } from "@/lib/assumptions-context";
import type { Assumptions } from "@/lib/types";
import { X } from "lucide-react";

const FIELDS: {
  key: keyof Assumptions;
  label: string;
  min: number;
  max: number;
  step: number;
}[] = [
  { key: "bed_day_gbp", label: "£ per blocked bed-day (King’s Fund)", min: 400, max: 700, step: 1 },
  { key: "kit_value", label: "Surgical kit value (£)", min: 100, max: 1200, step: 10 },
  { key: "kwh_per_bed_day", label: "kWh per bed-day", min: 35, max: 45, step: 1 },
  { key: "liters_per_bed_day", label: "Liters water per bed-day", min: 300, max: 1100, step: 10 },
  { key: "waste_kg_per_bed_day", label: "Clinical waste kg / bed-day", min: 3.5, max: 5.5, step: 0.1 },
  { key: "incineration_fee", label: "Incineration fee (£/t)", min: 100, max: 800, step: 10 },
];

export function AssumptionsDrawer() {
  const { assumptions, setAssumptions, open, setOpen } = useAssumptions();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/25">
      <button
        type="button"
        className="flex-1"
        aria-label="Close assumptions"
        onClick={() => setOpen(false)}
      />
      <aside className="flex h-full w-full max-w-md flex-col border-l border-[var(--hairline)] bg-white">
        <div className="flex items-center justify-between px-5 py-4">
          <div>
            <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-reflow-teal-deep">
              Assumptions
            </h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Cited L2 factors — recalculates £ and SDG 12
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Done"
            className="rounded-full px-3 py-1.5 text-sm font-semibold text-reflow-teal hover:bg-mist"
          >
            Done
          </button>
        </div>
        <div className="flex-1 space-y-6 overflow-y-auto border-t border-[var(--hairline)] px-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {FIELDS.map((f) => (
            <label key={f.key} className="block">
              <span className="flex justify-between gap-2 text-sm text-slate-600">
                {f.label}
                <span className="metric-num shrink-0 text-reflow-teal-deep">
                  {assumptions[f.key]}
                </span>
              </span>
              <input
                type="range"
                min={f.min}
                max={f.max}
                step={f.step}
                value={assumptions[f.key]}
                onChange={(e) =>
                  setAssumptions({ ...assumptions, [f.key]: Number(e.target.value) })
                }
                className="mt-2 h-1.5 w-full cursor-pointer accent-reflow-teal"
              />
            </label>
          ))}
        </div>
        <button type="button" className="sr-only" onClick={() => setOpen(false)}>
          <X />
        </button>
      </aside>
    </div>
  );
}
