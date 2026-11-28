"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAssumptions } from "@/lib/assumptions-context";
import { useRole } from "@/lib/role-context";
import { ROLE_LABELS, type Role } from "@/lib/types";
import {
  DataLegend,
  GhostButton,
  ListRow,
  PageHero,
  PrimaryButton,
} from "@/components/ui";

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

  const deliveryMode = mode || n8nStatus?.mode || "local_fallback";

  return (
    <div className="space-y-16">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <PageHero
          title="Autopilot"
          description="Four live workflows · n8n dual-mode fallback · role-locked approvals."
        />
        <div className="flex w-full flex-wrap gap-3 sm:w-auto">
          <select
            aria-label="Select country for autopilot"
            value={iso3}
            onChange={(e) => setIso3(e.target.value)}
            className="min-h-[44px] flex-1 rounded-xl border border-[var(--hairline)] bg-white px-3 py-2 text-[15px] font-medium text-reflow-teal-deep sm:flex-none"
          >
            {countries.map((c) => (
              <option key={c.iso3} value={c.iso3}>
                {c.name} ({c.iso3})
              </option>
            ))}
          </select>
          <PrimaryButton type="button" onClick={runAll} className="flex-1 sm:flex-none">
            Run all 4
          </PrimaryButton>
        </div>
      </div>

      <p className="text-[17px] text-slate-500">
        Delivery mode <span className="font-medium text-reflow-teal-deep">{deliveryMode}</span>
        {n8nStatus && (
          <>
            {" "}
            · {n8nStatus.configured_count}/{n8nStatus.total_workflows} n8n webhooks ·{" "}
            {n8nStatus.tickets_pending} pending tickets
          </>
        )}{" "}
        · Active role <span className="font-medium text-reflow-teal-deep">{ROLE_LABELS[role]}</span>
      </p>

      {singleNotice && (
        <p className="border-l-2 border-eco-teal pl-4 text-[17px] text-reflow-teal-deep">{singleNotice}</p>
      )}
      {error && <p className="text-sm text-health-red">{error}</p>}

      <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
        <ListRow
          title="Burnout watchdog"
          description={`Scan ${iso3} regions for 2-quarter burnout >68 or ED <70%.`}
          showChevron={false}
          trailing={
            <GhostButton type="button" onClick={runWatchdog} className="!min-h-[36px] !px-4 !py-1.5 !text-sm">
              Scan regions
            </GhostButton>
          }
        />
        <ListRow
          title="Paired load and swap"
          description="Emit patient-rebalance and supply-swap ticket when net £ and CO₂e > 0."
          showChevron={false}
          trailing={
            <GhostButton type="button" onClick={runPairedSwap} className="!min-h-[36px] !px-4 !py-1.5 !text-sm">
              Dispatch paired swap
            </GhostButton>
          }
        />
        <ListRow
          title="PO blocker (500 kits)"
          description="Intercept duplicate purchase order when sister surplus covers demand."
          showChevron={false}
          trailing={
            <GhostButton type="button" onClick={runPoBlocker} className="!min-h-[36px] !px-4 !py-1.5 !text-sm">
              Test PO
            </GhostButton>
          }
        />
        <ListRow
          title="CFO and SDG 12 receipt"
          description="Generate downloadable £, bed-day, kWh, water, and CO₂e certificate."
          showChevron={false}
          trailing={
            <GhostButton type="button" onClick={runCfoReceipt} className="!min-h-[36px] !px-4 !py-1.5 !text-sm">
              Issue receipt
            </GhostButton>
          }
        />
      </div>

      {workflows.length > 0 && (
        <section className="border-t border-[var(--hairline)] pt-14">
          <p className="section-label">Last run</p>
          <div className="mt-6 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
            {workflows.map((w) => {
              const neededRole: Role = w.requires_role || "ward_ops";
              return (
                <ListRow
                  key={w.id}
                  title={w.name}
                  description={w.summary}
                  showChevron={false}
                  meta={<span className="text-sm text-slate-500">{w.status}</span>}
                  trailing={
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      {w.ticket_id && (
                        <button
                          type="button"
                          onClick={() => approveTicket(w.ticket_id!, neededRole)}
                          className="text-[15px] font-semibold text-reflow-teal hover:opacity-80"
                        >
                          Approve ({ROLE_LABELS[neededRole]})
                        </button>
                      )}
                      {w.receipt_id && (
                        <Link
                          href={`/app/receipt/${w.receipt_id}`}
                          className="text-[15px] font-semibold text-reflow-teal hover:opacity-80"
                        >
                          Open receipt
                        </Link>
                      )}
                    </div>
                  }
                />
              );
            })}
          </div>
        </section>
      )}

      {receiptId && (
        <GhostButton href={`/app/receipt/${receiptId}`}>Open latest receipt {receiptId}</GhostButton>
      )}

      <section className="border-t border-[var(--hairline)] pt-14">
        <div className="flex items-center justify-between gap-4">
          <p className="section-label">Activity ledger</p>
          <Link href="/app/audit" className="text-[15px] font-semibold text-slate-500 hover:text-reflow-teal">
            Full audit
          </Link>
        </div>
        <div className="mt-6 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
          {ledger.map((row) => (
            <ListRow
              key={String(row.id)}
              title={String(row.action)}
              description={`${String(row.role ?? "public")} · ${String(row.ts)}`}
              showChevron={false}
              meta={
                row.allowed === false ? (
                  <span className="text-sm text-health-red">Refused</span>
                ) : undefined
              }
            />
          ))}
          {!ledger.length && (
            <p className="py-8 text-center text-[17px] text-slate-500">Run autopilot to populate the ledger.</p>
          )}
        </div>
        <DataLegend className="mt-10" />
      </section>
    </div>
  );
}