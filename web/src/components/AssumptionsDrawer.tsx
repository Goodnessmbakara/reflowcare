"use client";

import { useAssumptions } from "@/lib/assumptions-context";
import type { Assumptions } from "@/lib/types";
import { X } from "lucide-react";

const FIELDS: { key: keyof Assumptions; label: string; min: number; max: number; step: number }[] = [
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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
      <button
        type="button"
        className="flex-1"
        aria-label="Close drawer"
        onClick={() => setOpen(false)}
      />
      <aside className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <h2 className="text-sm font-bold text-reflow-teal">CFO & eco assumptions</h2>
            <p className="text-xs text-slate-500">L2 editable factors — recalculates £ / SDG 12</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close drawer"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {FIELDS.map((f) => (
            <label key={f.key} className="block text-sm">
              <span className="mb-1 flex justify-between gap-2 font-medium text-slate-700">
                {f.label}
                <span className="metric-num shrink-0 text-reflow-teal">{assumptions[f.key]}</span>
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
                className="mt-1 h-2 w-full cursor-pointer accent-reflow-teal"
              />
            </label>
          ))}
        </div>
      </aside>
    </div>
  );
}
