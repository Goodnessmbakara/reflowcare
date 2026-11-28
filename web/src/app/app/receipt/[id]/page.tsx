"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { SourceBadge } from "@/components/SourceBadge";

export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    api
      .receipt(id)
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
  }, [id]);

  function downloadJson() {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reflowcare-receipt-${id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadMd() {
    if (!data) return;
    const md = `# ReflowCare CFO & SDG 12 Receipt\n\n**ID:** ${id}\n**Country:** ${data.country_name} (${data.iso3})\n\n- Weeks cut: ${data.weeks_cut}\n- Beds unlocked: ${data.beds_unlocked}\n- £ rescued: ${data.gbp_rescued}\n- kWh: ${data.kwh}\n- Liters: ${data.liters}\n- Waste kg: ${data.waste_kg}\n- CO₂e t: ${data.co2e_tonnes}\n\nL1 synthetic · L2 cited assumptions\n`;
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reflowcare-receipt-${id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (error) return <p className="text-sm text-health-red">{error}</p>;
  if (!data) return <p className="text-sm text-slate-500">Loading receipt…</p>;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            CFO &amp; SDG 12 certificate
          </p>
          <h1 className="text-2xl font-semibold text-reflow-teal-deep">
            {String(data.country_name)}
          </h1>
          <p className="text-xs text-slate-500">Receipt {id}</p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <button type="button" onClick={downloadMd} className="min-h-[40px] flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold sm:flex-none">
            Markdown
          </button>
          <button type="button" onClick={downloadJson} className="min-h-[40px] flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold sm:flex-none">
            JSON
          </button>
          <button type="button" onClick={() => window.print()} className="min-h-[40px] flex-1 rounded-lg bg-reflow-teal px-3 py-1.5 text-xs font-bold text-white sm:flex-none">
            Print
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Cell label="Weeks cut" value={String(data.weeks_cut)} />
        <Cell label="Beds" value={String(data.beds_unlocked)} />
        <Cell label="£ rescued" value={`£${Number(data.gbp_rescued).toLocaleString()}`} />
        <Cell label="Kits" value={String(data.kits_rescued)} />
        <Cell label="kWh" value={Number(data.kwh).toLocaleString()} />
        <Cell label="Liters" value={Number(data.liters).toLocaleString()} />
        <Cell label="Waste kg" value={String(data.waste_kg)} />
        <Cell label="CO₂e t" value={String(data.co2e_tonnes)} />
      </div>

      <div className="flex gap-2">
        <SourceBadge layer="L1" />
        <SourceBadge layer="L2" />
      </div>

      <Link href="/app/autopilot" className="text-sm font-semibold text-reflow-teal">
        ← Back to autopilot
      </Link>
    </div>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <p className="text-[10px] uppercase text-slate-500">{label}</p>
      <p className="metric-num break-words text-base text-reflow-teal sm:text-lg">{value}</p>
    </div>
  );
}
