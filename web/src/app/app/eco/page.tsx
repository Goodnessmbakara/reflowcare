"use client";

import { useAssumptions } from "@/lib/assumptions-context";
import { SourceBadge } from "@/components/SourceBadge";

export default function EcoPage() {
  const { assumptions, setOpen } = useAssumptions();

  // Demo bed-days from a typical rescue
  const bedDays = 120;
  const kitsKg = 96;
  const kwh = bedDays * assumptions.kwh_per_bed_day;
  const liters = bedDays * assumptions.liters_per_bed_day;
  const waste = bedDays * assumptions.waste_kg_per_bed_day + kitsKg;
  const co2e = (bedDays * 42 + kitsKg * 2.8) / 1000;
  const score = Math.min(100, Math.round(55 + (40 / assumptions.kwh_per_bed_day) * 20));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-reflow-teal-deep">Environmental ledger</h1>
          <p className="text-sm text-slate-500">SDG 12 Green Care — bed-days &amp; rescued kits → kWh, water, waste, CO₂e.</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-reflow-teal"
        >
          Edit assumptions
        </button>
      </div>

      <div className="rounded-lg border border-eco-teal/30 bg-white p-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-wide text-eco-teal">Green Care score</p>
        <p className="metric-num mt-2 text-5xl text-reflow-teal">{score}</p>
        <p className="mt-1 text-xs text-slate-500">0–100 normalized efficiency</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Meter label="Electricity" value={`${kwh.toLocaleString()} kWh`} />
        <Meter label="Water" value={`${liters.toLocaleString()} L`} />
        <Meter label="Clinical waste" value={`${waste.toFixed(1)} kg`} />
        <Meter label="Carbon" value={`${co2e.toFixed(2)} t CO₂e`} />
      </div>

      <div className="flex flex-wrap gap-2 text-xs text-slate-500">
        <SourceBadge layer="L2" />
        <span>
          Defaults: {assumptions.kwh_per_bed_day} kWh · {assumptions.liters_per_bed_day} L ·{" "}
          {assumptions.waste_kg_per_bed_day} kg / bed-day — editable CFO drawer.
        </span>
      </div>
    </div>
  );
}

function Meter({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className="metric-num mt-1 text-lg text-eco-teal">{value}</p>
    </div>
  );
}
