"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useRole } from "@/lib/role-context";
import { ROLE_LABELS } from "@/lib/types";
import { DataLegend, GhostButton, Metric, PageHero, PrimaryButton } from "@/components/ui";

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
    <div className="mx-auto max-w-3xl space-y-14">
      <PageHero
        label="CFO and SDG 12 certificate"
        title={String(data.country_name)}
        description={`Receipt ${id}`}
        actions={
          <>
            <GhostButton type="button" onClick={downloadMd}>
              Markdown
            </GhostButton>
            <GhostButton type="button" onClick={downloadJson}>
              JSON
            </GhostButton>
            <PrimaryButton type="button" onClick={printCert}>
              Print (CFO)
            </PrimaryButton>
          </>
        }
      />

      {role !== "cfo" && (
        <p className="text-[17px] leading-relaxed text-slate-500">
          Viewing in <span className="font-medium text-reflow-teal-deep">{ROLE_LABELS[role]}</span>{" "}
          mode. Switch to CFO in the top bar to export or print this certificate.
        </p>
      )}

      <div className="grid gap-10 sm:grid-cols-2">
        <Metric label="Weeks cut" value={String(data.weeks_cut)} size="sm" />
        <Metric label="Beds unlocked" value={String(data.beds_unlocked)} size="sm" />
        <Metric
          label="£ rescued"
          value={`£${Number(data.gbp_rescued).toLocaleString()}`}
          size="sm"
        />
        <Metric label="Kits rescued" value={String(data.kits_rescued)} size="sm" />
        <Metric label="Electricity" value={Number(data.kwh).toLocaleString()} tone="eco" size="sm" />
        <Metric label="Water" value={Number(data.liters).toLocaleString()} tone="eco" size="sm" />
        <Metric label="Waste diverted" value={`${data.waste_kg} kg`} tone="eco" size="sm" />
        <Metric label="Carbon" value={`${data.co2e_tonnes} t CO₂e`} tone="eco" size="sm" />
      </div>

      <section className="border-t border-[var(--hairline)] pt-10">
        <p className="section-label">Certificate provenance</p>
        <dl className="mt-6 space-y-4 text-[17px]">
          <div className="flex justify-between gap-4 border-b border-[var(--hairline)] pb-3">
            <dt className="text-slate-500">Issued at</dt>
            <dd className="font-medium text-reflow-teal-deep">{String(data.created_at || "—")}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-[var(--hairline)] pb-3">
            <dt className="text-slate-500">Delivery mode</dt>
            <dd className="font-medium text-reflow-teal-deep">{String(data.mode || "local_fallback")}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-[var(--hairline)] pb-3">
            <dt className="text-slate-500">Issued by role</dt>
            <dd className="font-medium text-reflow-teal-deep">{String(data.issued_by_role || "cfo")}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-[var(--hairline)] pb-3">
            <dt className="text-slate-500">Audit hash</dt>
            <dd className="truncate font-mono text-sm text-reflow-teal-deep">
              {data.audit_hash ? String(data.audit_hash).slice(0, 18) + "…" : "pending"}
            </dd>
          </div>
        </dl>
      </section>

      <DataLegend />

      <Link href="/app/autopilot" className="text-[15px] font-semibold text-reflow-teal hover:opacity-80">
        ← Back to autopilot
      </Link>
    </div>
  );
}