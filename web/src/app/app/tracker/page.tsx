"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import { useFacility } from "@/lib/facility-context";
import { useRole } from "@/lib/role-context";
import {
  GhostButton,
  ListRow,
  Metric,
  PageHero,
  PrimaryButton,
} from "@/components/ui";
import {
  ROLE_SHORT_LABELS,
  type FacilityTicket,
  type Role,
  type TicketUiStage,
} from "@/lib/types";

const STAGE_ORDER: TicketUiStage[] = [
  "triggered",
  "awaiting_approval",
  "approved_in_transit",
  "completed",
  "refused_rbac",
  "rejected",
];

function stageCountLabel(stage: TicketUiStage): string {
  if (stage === "refused_rbac") return "Refused — RBAC";
  if (stage === "approved_in_transit") return "In transit";
  return stage.replaceAll("_", " ");
}

type AuditRow = {
  id?: string;
  ts?: string;
  action?: string;
  role?: string | null;
  allowed?: boolean;
  detail?: Record<string, unknown>;
};

export default function FacilityTrackerPage() {
  const { facility } = useFacility();
  const { role, requireRole } = useRole();
  const [tickets, setTickets] = useState<FacilityTicket[]>([]);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [lastPolled, setLastPolled] = useState<string | null>(null);
  const [filterIso, setFilterIso] = useState(false);
  const [ledgerMode, setLedgerMode] = useState<string>("memory");

  const refresh = useCallback(async () => {
    try {
      const [ticketRows, auditRows, ledger] = await Promise.all([
        api.tickets(filterIso && facility?.iso3 ? { iso3: facility.iso3 } : undefined),
        api.audit(40),
        api.ledgerStatus().catch(() => ({ mode: "memory" })),
      ]);
      setTickets(ticketRows);
      setAudit(auditRows as AuditRow[]);
      setLedgerMode(String((ledger as { mode?: string }).mode || "memory"));
      setLastPolled(new Date().toISOString());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load tracker");
    } finally {
      setLoading(false);
    }
  }, [facility?.iso3, filterIso]);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => {
      void refresh();
    }, 4000);
    return () => window.clearInterval(id);
  }, [refresh]);

  const refusedRows = useMemo(
    () =>
      audit.filter(
        (row) =>
          row.allowed === false &&
          (row.action === "n8n.approval" ||
            row.action === "po.test" ||
            row.action === "supply.swap_approve" ||
            row.action === "simulate.commit" ||
            row.action === "receipt.issue" ||
            row.action === "swap.dispatch"),
      ),
    [audit],
  );

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const stage of STAGE_ORDER) map[stage] = 0;
    for (const t of tickets) {
      const stage = (t.ui_stage || "awaiting_approval") as string;
      map[stage] = (map[stage] || 0) + 1;
    }
    map.refused_rbac =
      (map.refused_rbac || 0) +
      refusedRows.filter((r) => {
        const tid = String(r.detail?.ticket_id || "");
        return !tickets.some((t) => t.ticket_id === tid && t.rbac_refused);
      }).length;
    return map;
  }, [tickets, refusedRows]);

  async function decide(ticket: FacilityTicket, approved: boolean) {
    const needed = ticket.required_role;
    if (!requireRole(needed, `${approved ? "Approve" : "Reject"} ${ticket.kind || "ticket"}`)) {
      try {
        await api.webhook({
          ticket_id: ticket.ticket_id,
          approved: false,
          role,
          actor: "facility-tracker",
          channel: "ui",
          required_role: needed,
        });
      } catch {
        /* expected 403 — refresh will surface Refused - RBAC */
      }
      void refresh();
      return;
    }
    setBusyId(ticket.ticket_id);
    try {
      await api.webhook({
        ticket_id: ticket.ticket_id,
        approved,
        role,
        actor: "facility-tracker",
        channel: "ui",
        required_role: needed,
      });
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Decision failed");
    } finally {
      setBusyId(null);
    }
  }

  async function markComplete(ticket: FacilityTicket) {
    setBusyId(ticket.ticket_id);
    try {
      await api.completeTicket(ticket.ticket_id, role);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Complete failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-14">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <PageHero
          label="My facility tracker"
          title={facility ? facility.facilityName : "Operational ticket board"}
          description="Live board for burnout alerts, patient-load swaps, expiring supply transfers, and intercepted POs. Syncs with n8n approval callbacks every 4 seconds. Ledger persists to Neon when configured, with in-memory fallback."
        />
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-[15px] text-slate-600">
            <input
              type="checkbox"
              checked={filterIso}
              onChange={(e) => setFilterIso(e.target.checked)}
              disabled={!facility}
              className="accent-reflow-teal"
            />
            Facility ISO3 only
          </label>
          <GhostButton type="button" onClick={() => void refresh()} className="!min-h-[44px]">
            <RefreshCw className="h-4 w-4" aria-hidden />
            Refresh
          </GhostButton>
          <PrimaryButton href="/app/autopilot">Run autopilot</PrimaryButton>
        </div>
      </div>

      <p className="text-[17px] text-slate-500">
        Polling live · Ledger {ledgerMode === "neon" ? "Neon" : "memory"}
        {lastPolled && ` · Last sync ${new Date(lastPolled).toLocaleTimeString()}`} · Active role{" "}
        {ROLE_SHORT_LABELS[role]}
      </p>

      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
        {STAGE_ORDER.map((stage) => (
          <Metric
            key={stage}
            label={stageCountLabel(stage)}
            value={counts[stage] || 0}
            size="sm"
          />
        ))}
      </div>

      {error && <p className="text-sm text-health-red">{error}</p>}

      {loading ? (
        <div className="flex items-center gap-2 text-[17px] text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Loading tickets…
        </div>
      ) : tickets.length === 0 ? (
        <div className="border-t border-[var(--hairline)] py-14 text-center">
          <p className="text-[17px] font-semibold text-reflow-teal-deep">No active tickets yet</p>
          <p className="mt-2 text-[17px] text-slate-500">
            Run autopilot workflows or a supply PO test to populate the board.
          </p>
          <Link
            href="/app/autopilot"
            className="mt-6 inline-block text-[15px] font-semibold text-reflow-teal hover:opacity-80"
          >
            Open autopilot
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
          {tickets.map((ticket) => {
            const stage = ticket.ui_stage || "awaiting_approval";
            const label = ticket.ui_stage_label || stage;
            const busy = busyId === ticket.ticket_id;
            const updated = ticket.decided_at
              ? new Date(ticket.decided_at).toLocaleString()
              : ticket.created_at
                ? new Date(ticket.created_at).toLocaleString()
                : "—";

            return (
              <ListRow
                key={ticket.ticket_id}
                title={ticket.summary || ticket.ticket_id}
                description={`${ticket.ticket_id} · ${ticket.iso3} · ${ticket.workflow_id} · Updated ${updated}`}
                showChevron={false}
                meta={
                  <span className="text-sm text-slate-500">
                    {label} · {ROLE_SHORT_LABELS[ticket.required_role as Role] || ticket.required_role}
                  </span>
                }
                trailing={
                  <div className="flex shrink-0 flex-wrap justify-end gap-2">
                    {(stage === "triggered" ||
                      stage === "awaiting_approval" ||
                      stage === "refused_rbac") && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void decide(ticket, true)}
                          className="text-[15px] font-semibold text-reflow-teal hover:opacity-80 disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void decide(ticket, false)}
                          className="text-[15px] font-semibold text-slate-500 hover:text-reflow-teal-deep disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {stage === "approved_in_transit" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void markComplete(ticket)}
                        className="inline-flex items-center gap-1 text-[15px] font-semibold text-eco-teal hover:opacity-80 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden />
                        Mark completed
                      </button>
                    )}
                  </div>
                }
              />
            );
          })}
        </div>
      )}

      {refusedRows.length > 0 && (
        <section className="border-t border-[var(--hairline)] pt-14">
          <p className="section-label">RBAC audit</p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep">
            Recent refusals
          </h2>
          <div className="mt-8 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
            {refusedRows.slice(0, 8).map((row) => (
              <ListRow
                key={String(row.id)}
                title={String(row.detail?.ticket_id || "—")}
                description={`${row.action} · role ${row.role || "—"}${row.ts ? ` · ${new Date(row.ts).toLocaleString()}` : ""}`}
                showChevron={false}
                meta={<span className="text-sm text-health-red">Refused</span>}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}