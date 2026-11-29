"use client";

import { useAssumptions } from "@/lib/assumptions-context";
import type { Assumptions } from "@/lib/types";

const FIELDS: {
  key: keyof Assumptions;
  label: string;
  min: number;
  max: number;
  step: number;
}[] = [
  { key: "bed_day_gbp", label: "£ per blocked bed-day (King’s Fund, L2)", min: 400, max: 700, step: 1 },
  { key: "kit_value", label: "Surgical kit value £ (L2)", min: 100, max: 1200, step: 10 },
  { key: "kwh_per_bed_day", label: "kWh per bed-day (L2)", min: 35, max: 45, step: 1 },
  { key: "liters_per_bed_day", label: "Litres of water per bed-day (L2)", min: 300, max: 1100, step: 10 },
  { key: "waste_kg_per_bed_day", label: "Clinical waste kg per bed-day (L2)", min: 3.5, max: 5.5, step: 0.1 },
  { key: "incineration_fee", label: "Incineration fee £ per tonne (L2)", min: 100, max: 800, step: 10 },
];

export function AssumptionsDrawer() {
  const { assumptions, setAssumptions, open, setOpen } = useAssumptions();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40">
      <button type="button" className="flex-1" aria-label="Close unit costs" onClick={() => setOpen(false)} />
      <aside className="flex h-full w-full max-w-md flex-col border-l border-hairline bg-paper">
        <div className="flex items-center justify-between px-6 py-4">
          <div>
            <h2 className="text-xl font-semibold tracking-[-0.01em] text-ink">Unit costs</h2>
            <p className="mt-2 text-xs text-muted">L2 factors. L1 waits stay untouched.</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} className="text-sm font-semibold text-action">
            Done
          </button>
        </div>
        <div className="flex-1 space-y-6 overflow-y-auto border-t border-hairline px-6 py-6">
          {FIELDS.map((field) => (
            <label key={field.key} className="block">
              <span className="flex items-baseline justify-between gap-4 text-xs font-semibold text-muted">
                {field.label}
                <span className="num text-sm text-ink">{assumptions[field.key]}</span>
              </span>
              <input
                type="range"
                min={field.min}
                max={field.max}
                step={field.step}
                value={assumptions[field.key]}
                onChange={(event) =>
                  setAssumptions({ ...assumptions, [field.key]: Number(event.target.value) })
                }
                className="mt-4 h-2 w-full cursor-pointer accent-reflow-teal"
              />
            </label>
          ))}
        </div>
      </aside>
    </div>
  );
}
