"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useRole } from "@/lib/role-context";
import { SourceBadge } from "@/components/SourceBadge";

type CountryOpt = { iso3: string; name: string };

type ClinicalPool = {
  id: string;
  name: string;
  status: string;
  risk: string;
  units_at_risk: number;
  est_gbp_value: number;
  driver: string;
};

type RegionPool = {
  system_code: string;
  name: string;
  status: string;
  risk: string;
  slowdown_index: number;
  wait_weeks: number;
};

type SupplyBoard = {
  iso3: string;
  country_name: string;
  pools: RegionPool[];
  clinical_pools: ClinicalPool[];
  match: {
    donor: string | null;
    donor_name?: string | null;
    receiver: string | null;
    receiver_name?: string | null;
  };
  est_gbp_recovery: number;
  est_co2e_saved_t: number;
  fhir_preview: Record<string, unknown>;
};

function SupplyInner() {
  const params = useSearchParams();
  const [countries, setCountries] = useState<CountryOpt[]>([
    { iso3: "GBR", name: "United Kingdom" },
  ]);
  const [iso3, setIso3] = useState(params.get("iso3") || "GBR");
  const { role, requireRole } = useRole();
  const [board, setBoard] = useState<SupplyBoard | null>(null);
  const [loading, setLoading] = useState(true);
  const [swapResult, setSwapResult] = useState<Record<string, unknown> | null>(null);
  const [swapErr, setSwapErr] = useState<string | null>(null);
  const [po, setPo] = useState<Record<string, unknown> | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api
      .countries()
      .then((list) => {
        if (list.length > 0) setCountries(list);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSwapResult(null);
    setPo(null);
    api
      .supply(iso3)
      .then((d) => {
        if (active) setBoard(d as unknown as SupplyBoard);
      })
      .catch((e) => {
        if (active) setErr(e instanceof Error ? e.message : "Failed to load supply board");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [iso3]);

  async function approveSwap() {
    setSwapErr(null);
    const body = {
      iso3,
      donor: board?.match.donor,
      receiver: board?.match.receiver,
      sku: "surgical_kit",
      qty: 120,
      role,
    };
    if (!requireRole("pharmacist", "Approve inter-hospital swap")) {
      try {
        await api.approveSwap(body);
      } catch {
        /* 403 expected — audit logged server-side */
      }
      return;
    }
    try {
      const res = await api.approveSwap(body);
      setSwapResult(res);
    } catch (e) {
      setSwapErr(e instanceof Error ? e.message : "Swap approval failed");
    }
  }

  async function testPo() {
    setErr(null);
    const targetRegion = board?.match.receiver || `${iso3}-R02`;
    const body = { iso3, region: targetRegion, sku: "surgical_kit", qty: 500, role };
    if (!requireRole("pharmacist", "Test / block purchase order")) {
      try {
        await api.poTest(body);
      } catch {
        /* expected 403 */
      }
      return;
    }
    try {
      const r = await api.poTest(body);
      setPo(r);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "PO test failed");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-reflow-teal-deep">Supply expiry &amp; swap</h1>
          <p className="text-sm text-slate-500">
            Four clinical pools for {board?.country_name || iso3} · Auto-swap matchmaker · PO blocker (Pharmacist).
          </p>
        </div>
        <label className="block text-xs">
          <span className="font-semibold text-slate-600">Country</span>
          <select
            value={iso3}
            onChange={(e) => setIso3(e.target.value)}
            className="mt-1 min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-reflow-teal-deep"
          >
            {countries.map((c) => (
              <option key={c.iso3} value={c.iso3}>
                {c.name} ({c.iso3})
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && !board && <p className="text-sm text-slate-500">Loading supply pools…</p>}

      {board && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {board.clinical_pools.map((p) => (
              <div key={p.id} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-reflow-teal-deep">{p.name}</p>
                  <span
                    className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      p.status === "surplus"
                        ? "bg-signal-amber/15 text-signal-amber"
                        : p.status === "shortage"
                          ? "bg-health-red/10 text-health-red"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {p.status} · {p.risk}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-600">{p.driver}</p>
                <div className="mt-3 flex items-center gap-4 text-xs">
                  <span className="metric-num text-reflow-teal">{p.units_at_risk} units</span>
                  <span className="metric-num text-slate-600">
                    £{p.est_gbp_value.toLocaleString()} exposure
                  </span>
                </div>
              </div>
            ))}
          </div>

          <section className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-reflow-teal">Auto-swap matchmaker</h2>
                <SourceBadge layer="L1" />
                <SourceBadge layer="L2" />
              </div>
              <span className="metric-num text-xs text-eco-teal">
                +£{board.est_gbp_recovery.toLocaleString()} · -{board.est_co2e_saved_t} t CO₂e
              </span>
            </div>
            <p className="text-sm text-slate-700">
              Donor <strong>{board.match.donor || "—"}</strong>{" "}
              {board.match.donor_name ? `(${board.match.donor_name})` : ""} → Receiver{" "}
              <strong>{board.match.receiver || "—"}</strong>{" "}
              {board.match.receiver_name ? `(${board.match.receiver_name})` : ""}. Net £ and CO₂e
              positive before ticket issues.
            </p>
            <pre className="mt-3 overflow-x-auto rounded-md bg-mist p-3 text-[11px] text-slate-600">
              {JSON.stringify(board.fhir_preview, null, 2)}
            </pre>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={approveSwap}
                className="min-h-[42px] rounded-lg bg-reflow-teal px-4 py-2 text-xs font-semibold text-white hover:bg-reflow-teal-deep"
              >
                Approve inter-hospital swap (Pharmacist)
              </button>
              <span className="text-[11px] text-slate-500">
                FHIR-shaped SupplyRequest preview — no live FHIR server in dataset.
              </span>
            </div>
            {swapErr && <p className="mt-2 text-xs text-health-red">{swapErr}</p>}
            {swapResult && (
              <div className="mt-3 rounded-md border border-ok-green/30 bg-ok-green/5 p-3 text-xs text-slate-700">
                Swap approved · Ticket <code>{String(swapResult.ticket_id)}</code> · Audit{" "}
                <code>{String(swapResult.audit_hash).slice(0, 12)}…</code>
              </div>
            )}
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-semibold text-reflow-teal">
              Test purchase order — 500 surgical kits ({board.match.receiver || `${iso3}-R02`})
            </h2>
            <button
              type="button"
              onClick={testPo}
              className="mt-3 min-h-[42px] w-full rounded-lg bg-reflow-teal px-4 py-2 text-xs font-semibold text-white hover:bg-reflow-teal-deep sm:w-auto"
            >
              Run PO blocker (Pharmacist)
            </button>
            {err && <p className="mt-2 text-xs text-health-red">{err}</p>}
            {po && (
              <div className="mt-3 rounded-md bg-mist p-3 text-sm">
                <p className={`font-semibold ${po.blocked ? "text-health-red" : "text-ok-green"}`}>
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

          <section className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="mb-2 flex items-center gap-2">
              <h2 className="text-sm font-semibold text-reflow-teal">
                Regional expiry &amp; surge telemetry ({board.pools.length} regions)
              </h2>
              <SourceBadge layer="L1" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-mist uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Region</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Risk</th>
                    <th className="px-3 py-2">Slowdown</th>
                    <th className="px-3 py-2">Wait (w)</th>
                  </tr>
                </thead>
                <tbody>
                  {board.pools.map((r) => (
                    <tr key={r.system_code} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-medium text-reflow-teal-deep">
                        {r.name} <span className="text-slate-400">({r.system_code})</span>
                      </td>
                      <td className="px-3 py-2 uppercase">{r.status}</td>
                      <td className="px-3 py-2 text-slate-600">{r.risk}</td>
                      <td className="metric-num px-3 py-2">{r.slowdown_index}×</td>
                      <td className="metric-num px-3 py-2">{r.wait_weeks}w</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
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
