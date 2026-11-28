"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useRole } from "@/lib/role-context";
import { SourceBadge } from "@/components/SourceBadge";

const POOLS = [
  { id: "surgical", name: "Elective surgical kits", risk: "Expiry <60d", status: "surplus" },
  { id: "pharma", name: "Acute ward pharmaceuticals", risk: "Watch", status: "balanced" },
  { id: "ed", name: "ED trauma consumables", risk: "Shortage", status: "shortage" },
  { id: "ppe", name: "Sterile PPE & dressings", risk: "Expiry <45d", status: "surplus" },
];

function SupplyInner() {
  const params = useSearchParams();
  const iso3 = params.get("iso3") || "GBR";
  const { role, requireRole } = useRole();
  const [po, setPo] = useState<Record<string, unknown> | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function testPo() {
    setErr(null);
    if (!requireRole("pharmacist", "Test / block purchase order")) {
      try {
        await api.poTest({ region: `${iso3}-R02`, sku: "surgical_kit", qty: 500, role });
      } catch {
        /* expected 403 */
      }
      return;
    }
    try {
      const r = await api.poTest({ region: `${iso3}-R02`, sku: "surgical_kit", qty: 500, role });
      setPo(r);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "PO test failed");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-reflow-teal-deep">Supply expiry & swap</h1>
        <p className="text-sm text-slate-500">
          Four clinical pools for {iso3} · Auto-swap matchmaker · PO blocker (Pharmacist).
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {POOLS.map((p) => (
          <div key={p.id} className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-sm font-bold text-reflow-teal-deep">{p.name}</p>
            <p className="mt-1 text-xs text-slate-500">{p.risk}</p>
            <span
              className={`mt-3 inline-block rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                p.status === "surplus"
                  ? "bg-signal-amber/15 text-signal-amber"
                  : p.status === "shortage"
                    ? "bg-health-red/10 text-health-red"
                    : "bg-slate-100 text-slate-600"
              }`}
            >
              {p.status}
            </span>
          </div>
        ))}
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="mb-2 flex items-center gap-2">
          <h2 className="text-sm font-bold text-reflow-teal">Auto-swap matchmaker</h2>
          <SourceBadge layer="L1" />
        </div>
        <p className="text-sm text-slate-700">
          Donor <strong>{iso3}-R02</strong> (surgical kits surplus) → Receiver <strong>{iso3}-R05</strong>{" "}
          (ED surge). Net £ and CO₂e positive before ticket issues.
        </p>
        <pre className="mt-3 overflow-x-auto rounded-md bg-mist p-3 text-[11px] text-slate-600">
{`{
  "resourceType": "SupplyRequest",
  "status": "active",
  "itemCodeableConcept": { "text": "surgical_kit" },
  "quantity": { "value": 120 },
  "deliverFrom": { "display": "${iso3}-R02" },
  "deliverTo": { "display": "${iso3}-R05" }
}`}
        </pre>
        <p className="mt-1 text-[10px] text-slate-500">FHIR-shaped preview only — no live FHIR server in dataset.</p>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-bold text-reflow-teal">Test purchase order — 500 surgical kits</h2>
        <button
          type="button"
          onClick={testPo}
          className="mt-3 min-h-[44px] w-full rounded-lg bg-reflow-teal px-4 py-2 text-sm font-bold text-white sm:w-auto"
        >
          Run PO blocker
        </button>
        {err && <p className="mt-2 text-xs text-health-red">{err}</p>}
        {po && (
          <div className="mt-3 rounded-md bg-mist p-3 text-sm">
            <p className="font-semibold text-health-red">
              {po.blocked ? "BLOCKED" : "ALLOWED"}
            </p>
            <p className="text-slate-600">{String(po.reason)}</p>
            {Boolean(po.gbp_protected) && (
              <p className="metric-num mt-1 text-reflow-teal">
                £{Number(po.gbp_protected).toLocaleString()} protected
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default function SupplyPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
      <SupplyInner />
    </Suspense>
  );
}
