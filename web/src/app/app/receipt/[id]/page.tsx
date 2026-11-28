"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useRole } from "@/lib/role-context";
import { ROLE_LABELS } from "@/lib/types";
import { SourceBadge } from "@/components/SourceBadge";

export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const { role, requireRole } = useRole();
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
    if (!requireRole("cfo", "Export CFO & SDG 12 certificate (JSON)")) return;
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
    if (!requireRole("cfo", "Export CFO & SDG 12 certificate (Markdown)")) return;
    const md = `# ReflowCare CFO & SDG 12 Receipt\n\n**ID:** ${id}\n**Country:** ${data.country_name} (${data.iso3})\n\n- Weeks cut: ${data.weeks_cut}\n- Beds unlocked: ${data.beds_unlocked}\n- £ rescued: ${data.gbp_rescued}\n- kWh: ${data.kwh}\n- Liters: ${data.liters}\n- Waste kg: ${data.waste_kg}\n- CO₂e t: ${data.co2e_tonnes}\n\nL1 synthetic · L2 cited assumptions\n`;
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reflowcare-receipt-${id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function printCert() {
    if (!requireRole("cfo", "Print CFO & SDG 12 certificate")) return;
    window.print();
  }

  if (error) return <p className="text-sm text-health-red">{error}</p>;
  if (!data) return <p className="text-sm text-slate-500">Loading receipt…</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="eyebrow text-eco-teal">CFO &amp; SDG 12 Certificate</p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal-deep sm:text-3xl">
            {String(data.country_name)}
          </h1>
          <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">Receipt {id}</p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <button
            type="button"
            onClick={downloadMd}
            className="min-h-[40px] flex-1 border border-slate-200 bg-white px-4 py-1.5 text-[13px] font-semibold text-reflow-teal-deep hover:bg-mist sm:flex-none"
          >
            Markdown
          </button>
          <button
            type="button"
            onClick={downloadJson}
            className="min-h-[40px] flex-1 border border-slate-200 bg-white px-4 py-1.5 text-[13px] font-semibold text-reflow-teal-deep hover:bg-mist sm:flex-none"
          >
            JSON
          </button>
          <button
            type="button"
            onClick={printCert}
            className="min-h-[40px] flex-1 bg-reflow-teal px-4 py-1.5 text-[13px] font-semibold text-white hover:bg-reflow-teal-deep sm:flex-none"
          >
            Print (CFO)
          </button>
        </div>
      </div>

      {role !== "cfo" && (
        <div className="border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          Viewing in <strong>{ROLE_LABELS[role]}</strong> mode. Switch to{" "}
          <strong>CFO</strong> in the top bar to export or print this certificate.
        </div>
      )}

      {/* Flush 8-cell KPI Grid */}
      <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 border border-slate-200 bg-white sm:grid-cols-4">
        <Cell label="Weeks cut" value={`${String(data.weeks_cut)}w`} />
        <Cell label="Beds" value={String(data.beds_unlocked)} />
        <Cell label="£ rescued" value={`£${Number(data.gbp_rescued).toLocaleString()}`} />
        <Cell label="Kits" value={String(data.kits_rescued)} />
        <Cell label="kWh" value={Number(data.kwh).toLocaleString()} />
        <Cell label="Liters" value={Number(data.liters).toLocaleString()} />
        <Cell label="Waste kg" value={String(data.waste_kg)} />
        <Cell label="CO₂e t" value={String(data.co2e_tonnes)} />
      </div>

      <div className="border border-slate-200 bg-white p-5 text-xs text-slate-600">
        <p className="font-display text-base font-bold text-reflow-teal-deep">
          Certificate provenance
        </p>
        <div className="mt-3 grid gap-2 font-mono sm:grid-cols-2 lg:grid-cols-4">
          <p className="tabular-nums">Issued at: {String(data.created_at || "—")}</p>
          <p>Delivery mode: {String(data.mode || "local_fallback")}</p>
          <p>Issued by role: {String(data.issued_by_role || "cfo")}</p>
          <p className="truncate tabular-nums">
            Audit hash:{" "}
            {data.audit_hash ? String(data.audit_hash).slice(0, 18) + "…" : "pending"}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <SourceBadge layer="L1" />
          <SourceBadge layer="L2" />
        </div>

        <Link href="/app/autopilot" className="text-sm font-semibold text-reflow-teal hover:underline">
          ← Back to autopilot
        </Link>
      </div>
    </div>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-4 lg:p-5">
      <p className="eyebrow text-slate-500">{label}</p>
      <p className="metric-num mt-1.5 break-words text-lg text-reflow-teal sm:text-xl">{value}</p>
    </div>
  );
}
