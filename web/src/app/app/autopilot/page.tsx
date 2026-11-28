"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAssumptions } from "@/lib/assumptions-context";
import { useRole } from "@/lib/role-context";
import { ROLE_LABELS, type Role } from "@/lib/types";
import { SourceBadge } from "@/components/SourceBadge";

type CountryOpt = { iso3: string; name: string };

type Workflow = {
  id: string;
  name: string;
  status: string;
  summary: string;
  ticket_id?: string;
  receipt_id?: string;
  requires_role?: Role;
};

type N8nStatus = {
  mode: string;
  configured_count: number;
  total_workflows: number;
  tickets_total: number;
  tickets_pending: number;
};

export default function AutopilotPage() {
  const { role, requireRole } = useRole();
  const { assumptions } = useAssumptions();
  const [countries, setCountries] = useState<CountryOpt[]>([
    { iso3: "GBR", name: "United Kingdom" },
  ]);
  const [iso3, setIso3] = useState("GBR");
  const [n8nStatus, setN8nStatus] = useState<N8nStatus | null>(null);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [mode, setMode] = useState<string | null>(null);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [singleNotice, setSingleNotice] = useState<string | null>(null);
  const [ledger, setLedger] = useState<Record<string, unknown>[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .countries()
      .then((list) => {
        if (list.length > 0) setCountries(list);
      })
      .catch(() => undefined);
    api
      .n8nStatus()
      .then((s) => setN8nStatus(s as unknown as N8nStatus))
      .catch(() => undefined);
    api
      .audit()
      .then((a) => setLedger(a.slice(0, 8)))
      .catch(() => undefined);
  }, []);

  async function refreshAudit() {
    const audit = await api.audit();
    setLedger(audit.slice(0, 8));
    api
      .n8nStatus()
      .then((s) => setN8nStatus(s as unknown as N8nStatus))
      .catch(() => undefined);
  }

  async function runAll() {
    setError(null);
    setSingleNotice(null);
    try {
      const res = (await api.automations(iso3, role, assumptions)) as {
        mode: string;
        workflows: Workflow[];
        receipt_id: string;
      };
      setMode(res.mode);
      setWorkflows(res.workflows);
      setReceiptId(res.receipt_id);
      await refreshAudit();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Run failed");
    }
  }

  async function runWatchdog() {
    setError(null);
    try {
      const res = (await api.n8nWatchdog(iso3)) as {
        flagged_count: number;
        scanned_regions: number;
      };
      setSingleNotice(
        `Watchdog scanned ${res.scanned_regions} regions in ${iso3}: ${res.flagged_count} flagged for 2Q strain.`,
      );
      await refreshAudit();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Watchdog failed");
    }
  }

  async function runPairedSwap() {
    setError(null);
    if (!requireRole("ward_ops", "Dispatch paired load + supply swap")) return;
    try {
      const res = (await api.n8nPairedSwap({ iso3, role, assumptions })) as {
        ticket_id: string;
        donor?: string;
        receiver?: string;
      };
      setSingleNotice(
        `Paired swap ticket ${res.ticket_id} issued (${res.donor || "?"} → ${res.receiver || "?"}).`,
      );
      await refreshAudit();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Paired swap failed");
    }
  }

  async function runPoBlocker() {
    setError(null);
    if (!requireRole("pharmacist", "Test PO blocker (500 kits)")) {
      try {
        await api.poTest({ iso3, region: `${iso3}-R02`, sku: "surgical_kit", qty: 500, role });
      } catch {
        /* 403 audit row written */
      }
      await refreshAudit();
      return;
    }
    try {
      const res = (await api.poTest({
        iso3,
        region: `${iso3}-R02`,
        sku: "surgical_kit",
        qty: 500,
        role,
      })) as { blocked?: boolean; reason?: string; gbp_protected?: number };
      setSingleNotice(
        `PO Check: ${res.blocked ? "BLOCKED" : "ALLOWED"} — ${res.reason} (£${Number(res.gbp_protected || 0).toLocaleString()} protected).`,
      );
      await refreshAudit();
    } catch (e) {
      setError(e instanceof Error ? e.message : "PO blocker failed");
    }
  }

  async function runCfoReceipt() {
    setError(null);
    if (!requireRole("cfo", "Issue CFO & SDG 12 receipt")) {
      try {
        await api.n8nCfoReceipt({ iso3, role, assumptions });
      } catch {
        /* 403 audit row written */
      }
      await refreshAudit();
      return;
    }
    try {
      const res = (await api.n8nCfoReceipt({ iso3, role, assumptions })) as { id: string };
      setReceiptId(res.id);
      setSingleNotice(`CFO & SDG 12 receipt ${res.id} issued.`);
      await refreshAudit();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Receipt issue failed");
    }
  }

  async function approveTicket(ticketId: string, needed: Role) {
    if (!requireRole(needed, "Approve autopilot ticket")) {
      try {
        await api.webhook({ ticket_id: ticketId, approved: false, role, actor: "demo" });
      } catch {
        /* ignore */
      }
      await refreshAudit();
      return;
    }
    await api.webhook({ ticket_id: ticketId, approved: true, role, actor: "demo" });
    await refreshAudit();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="eyebrow text-eco-teal">n8n Dual-Mode Orchestration</p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal-deep sm:text-3xl">
            Autopilot
          </h1>
          <p className="mt-2 text-[15px] leading-[1.55] text-slate-600">
            Four live workflows · n8n dual-mode fallback · role-locked approvals.
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <select
            aria-label="Select country for autopilot"
            value={iso3}
            onChange={(e) => setIso3(e.target.value)}
            className="min-h-[44px] border border-slate-200 bg-white px-3 py-2 text-[15px] font-medium text-reflow-teal-deep"
          >
            {countries.map((c) => (
              <option key={c.iso3} value={c.iso3}>
                {c.name} ({c.iso3})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={runAll}
            className="min-h-[44px] flex-1 bg-reflow-teal px-5 py-2 text-[15px] font-semibold text-white hover:bg-reflow-teal-deep sm:flex-none"
          >
            Run all 4
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border border-slate-200 bg-white px-5 py-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <SourceBadge layer="L1" />
          <span className="font-mono font-semibold text-reflow-teal-deep">
            Delivery mode: {mode || n8nStatus?.mode || "local_fallback"}
          </span>
          {n8nStatus && (
            <span className="font-mono text-slate-500 tabular-nums">
              · {n8nStatus.configured_count}/{n8nStatus.total_workflows} n8n webhooks configured ·{" "}
              {n8nStatus.tickets_pending} pending tickets
            </span>
          )}
        </div>
        <span className="font-mono text-[11px] text-slate-500">
          Active role: <strong className="text-reflow-teal-deep">{ROLE_LABELS[role]}</strong>
        </span>
      </div>

      {singleNotice && (
        <div className="border border-eco-teal/30 bg-eco-teal/5 px-5 py-3 font-mono text-xs text-reflow-teal-deep">
          {singleNotice}
        </div>
      )}
      {error && <p className="text-sm text-health-red">{error}</p>}

      {/* Flush 4-col individual workflow triggers */}
      <div className="grid divide-y divide-slate-200 border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <div className="flex flex-col justify-between p-5 lg:p-6">
          <div>
            <p className="eyebrow text-slate-400">01 · Watchdog</p>
            <p className="mt-2 font-display text-base font-bold text-reflow-teal-deep">
              Burnout Watchdog
            </p>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-slate-600">
              Scan <span className="font-mono">{iso3}</span> regions for 2-quarter burnout &gt;68
              or ED &lt;70%.
            </p>
          </div>
          <button
            type="button"
            onClick={runWatchdog}
            className="mt-4 min-h-[38px] border border-slate-200 bg-mist/40 px-3 py-1.5 text-xs font-semibold text-reflow-teal hover:bg-mist"
          >
            Scan regions
          </button>
        </div>

        <div className="flex flex-col justify-between p-5 sm:border-l sm:border-slate-200 lg:border-l-0 lg:p-6">
          <div>
            <p className="eyebrow text-slate-400">02 · Ward Ops</p>
            <p className="mt-2 font-display text-base font-bold text-reflow-teal-deep">
              Paired Load + Swap
            </p>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-slate-600">
              Emit patient-rebalance + supply-swap ticket when net £ &amp; CO₂e &gt; 0.
            </p>
          </div>
          <button
            type="button"
            onClick={runPairedSwap}
            className="mt-4 min-h-[38px] border border-slate-200 bg-mist/40 px-3 py-1.5 text-xs font-semibold text-reflow-teal hover:bg-mist"
          >
            Dispatch paired swap
          </button>
        </div>

        <div className="flex flex-col justify-between p-5 sm:border-t sm:border-slate-200 lg:border-t-0 lg:p-6">
          <div>
            <p className="eyebrow text-slate-400">03 · Pharmacist</p>
            <p className="mt-2 font-display text-base font-bold text-reflow-teal-deep">
              PO Blocker (500 Kits)
            </p>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-slate-600">
              Intercept duplicate purchase order when sister surplus covers demand.
            </p>
          </div>
          <button
            type="button"
            onClick={runPoBlocker}
            className="mt-4 min-h-[38px] border border-slate-200 bg-mist/40 px-3 py-1.5 text-xs font-semibold text-reflow-teal hover:bg-mist"
          >
            Test PO (500 kits)
          </button>
        </div>

        <div className="flex flex-col justify-between p-5 sm:border-l sm:border-t sm:border-slate-200 lg:border-l-0 lg:border-t-0 lg:p-6">
          <div>
            <p className="eyebrow text-slate-400">04 · CFO</p>
            <p className="mt-2 font-display text-base font-bold text-reflow-teal-deep">
              CFO &amp; SDG 12 Receipt
            </p>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-slate-600">
              Generate downloadable £, bed-day, kWh, water &amp; CO₂e certificate.
            </p>
          </div>
          <button
            type="button"
            onClick={runCfoReceipt}
            className="mt-4 min-h-[38px] border border-slate-200 bg-mist/40 px-3 py-1.5 text-xs font-semibold text-reflow-teal hover:bg-mist"
          >
            Issue CFO receipt
          </button>
        </div>
      </div>

      {workflows.length > 0 && (
        <div className="grid divide-y divide-slate-200 border border-slate-200 bg-white md:grid-cols-2 md:divide-x md:divide-y-0">
          {workflows.map((w, idx) => {
            const neededRole: Role = w.requires_role || "ward_ops";
            return (
              <div
                key={w.id}
                className={`p-5 ${idx >= 2 ? "md:border-t md:border-slate-200" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-reflow-teal-deep">
                    {w.name}
                  </h2>
                  <span className="shrink-0 bg-mist px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-slate-600">
                    {w.status}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-[1.55] text-slate-600">{w.summary}</p>
                {w.ticket_id && (
                  <button
                    type="button"
                    onClick={() => approveTicket(w.ticket_id!, neededRole)}
                    className="mt-3 inline-flex min-h-[36px] items-center text-xs font-semibold text-reflow-teal hover:underline"
                  >
                    Approve ticket ({ROLE_LABELS[neededRole]})
                  </button>
                )}
                {w.receipt_id && (
                  <Link
                    href={`/app/receipt/${w.receipt_id}`}
                    className="mt-3 inline-flex min-h-[36px] items-center text-xs font-semibold text-reflow-teal hover:underline"
                  >
                    Open CFO receipt →
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}

      {receiptId && (
        <Link
          href={`/app/receipt/${receiptId}`}
          className="inline-flex min-h-[40px] items-center border border-slate-200 bg-white px-4 py-2 font-mono text-xs font-semibold text-reflow-teal hover:bg-mist"
        >
          Open latest receipt {receiptId} →
        </Link>
      )}

      <section className="border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h2 className="font-display text-base font-bold text-reflow-teal">Activity ledger</h2>
          <Link href="/app/audit" className="text-xs font-semibold text-slate-500 hover:underline">
            Full audit →
          </Link>
        </div>
        <ul className="divide-y divide-slate-100">
          {ledger.map((row) => (
            <li
              key={String(row.id)}
              className="break-words px-5 py-2.5 font-mono text-xs text-slate-600 tabular-nums"
            >
              <span className="font-semibold text-reflow-teal">{String(row.action)}</span> ·{" "}
              {String(row.role ?? "public")} · {String(row.ts)}
              {row.allowed === false && (
                <span className="ml-2 text-health-red">refused</span>
              )}
            </li>
          ))}
          {!ledger.length && (
            <li className="px-5 py-4 text-xs text-slate-500">
              Run autopilot to populate the ledger.
            </li>
          )}
        </ul>
      </section>
    </div>
  );
}
