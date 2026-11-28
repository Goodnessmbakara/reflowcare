"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useRole } from "@/lib/role-context";
import {
  DataLegend,
  ListRow,
  Metric,
  PageHero,
  PrimaryButton,
} from "@/components/ui";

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
    <div className="space-y-16">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <PageHero
          title="Supply expiry and swap"
          description={`Four clinical pools for ${board?.country_name || iso3}. Auto-swap matchmaker and PO blocker (pharmacist).`}
        />
        <label className="block min-w-[200px]">
          <span className="section-label">Country</span>
          <select
            value={iso3}
            onChange={(e) => setIso3(e.target.value)}
            className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--hairline)] bg-white px-3 py-2 text-[15px] font-medium text-reflow-teal-deep"
          >
            {countries.map((c) => (
              <option key={c.iso3} value={c.iso3}>
                {c.name} ({c.iso3})
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && !board && <p className="text-[17px] text-slate-500">Loading supply pools…</p>}

      {board && (
        <>
          <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
            {board.clinical_pools.map((p) => (
              <ListRow
                key={p.id}
                title={p.name}
                description={p.driver}
                showChevron={false}
                meta={
                  <span className="text-sm text-slate-500">
                    {p.status} · {p.risk}
                  </span>
                }
                trailing={
                  <span className="shrink-0 text-right text-sm text-slate-600">
                    <span className="metric-num block text-reflow-teal-deep">{p.units_at_risk} units</span>
                    <span className="metric-num block">£{p.est_gbp_value.toLocaleString()}</span>
                  </span>
                }
              />
            ))}
          </div>

          <section className="border-t border-[var(--hairline)] pt-14">
            <p className="section-label">Auto-swap matchmaker</p>
            <div className="mt-4 flex flex-wrap gap-8">
              <Metric
                label="£ recovery"
                value={`+£${board.est_gbp_recovery.toLocaleString()}`}
                size="sm"
                tone="eco"
              />
              <Metric label="Carbon saved" value={`−${board.est_co2e_saved_t} t CO₂e`} size="sm" tone="eco" />
            </div>
            <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-slate-500">
              Donor <strong className="font-medium text-reflow-teal-deep">{board.match.donor || "—"}</strong>
              {board.match.donor_name ? ` (${board.match.donor_name})` : ""} → Receiver{" "}
              <strong className="font-medium text-reflow-teal-deep">{board.match.receiver || "—"}</strong>
              {board.match.receiver_name ? ` (${board.match.receiver_name})` : ""}. Net £ and CO₂e positive before
              ticket issues.
            </p>
            <pre className="mt-6 overflow-x-auto rounded-xl border border-[var(--hairline)] bg-mist/40 p-4 text-[13px] text-slate-600">
              {JSON.stringify(board.fhir_preview, null, 2)}
            </pre>
            <PrimaryButton type="button" onClick={approveSwap} className="mt-6">
              Approve inter-hospital swap (pharmacist)
            </PrimaryButton>
            <p className="mt-3 text-[13px] text-slate-500">
              FHIR-shaped SupplyRequest preview — no live FHIR server in dataset.
            </p>
            {swapErr && <p className="mt-2 text-sm text-health-red">{swapErr}</p>}
            {swapResult && (
              <p className="mt-4 text-[17px] text-slate-600">
                Swap approved · Ticket <code className="text-sm">{String(swapResult.ticket_id)}</code> · Audit{" "}
                <code className="text-sm">{String(swapResult.audit_hash).slice(0, 12)}…</code>
              </p>
            )}
            <DataLegend className="mt-8" />
          </section>

          <section className="border-t border-[var(--hairline)] pt-14">
            <p className="section-label">Purchase order test</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep">
              500 surgical kits ({board.match.receiver || `${iso3}-R02`})
            </h2>
            <PrimaryButton type="button" onClick={testPo} className="mt-6">
              Run PO blocker (pharmacist)
            </PrimaryButton>
            {err && <p className="mt-2 text-sm text-health-red">{err}</p>}
            {po && (
              <div className="mt-6 border-t border-[var(--hairline)] pt-6">
                <p
                  className={`text-[17px] font-semibold ${po.blocked ? "text-health-red" : "text-eco-teal"}`}
                >
                  {po.blocked ? "Blocked" : "Allowed"}
                </p>
                <p className="mt-1 text-[17px] text-slate-500">{String(po.reason)}</p>
                {Boolean(po.gbp_protected) && (
                  <p className="metric-num mt-2 text-[17px] text-reflow-teal-deep">
                    £{Number(po.gbp_protected).toLocaleString()} protected
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="border-t border-[var(--hairline)] pt-14">
            <p className="section-label">Regional telemetry</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep">
              Expiry and surge ({board.pools.length} regions)
            </h2>
            <div className="mt-8 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
              {board.pools.map((r) => (
                <ListRow
                  key={r.system_code}
                  title={r.name}
                  description={`${r.system_code} · ${r.status} · ${r.risk}`}
                  showChevron={false}
                  meta={
                    <span className="metric-num text-sm text-slate-500">
                      {r.slowdown_index}× slowdown · {r.wait_weeks}w wait
                    </span>
                  }
                />
              ))}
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