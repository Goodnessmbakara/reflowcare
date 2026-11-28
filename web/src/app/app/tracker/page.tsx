"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Radio,
  RefreshCw,
  ShieldAlert,
  Ticket,
} from "lucide-react";
import { api } from "@/lib/api";
import { useFacility } from "@/lib/facility-context";
import { useRole } from "@/lib/role-context";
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

const STAGE_STYLES: Record<string, string> = {
  triggered: "bg-amber-50 text-amber-800 border-amber-200",
  awaiting_approval: "bg-sky-50 text-sky-800 border-sky-200",
  approved_in_transit: "bg-indigo-50 text-indigo-800 border-indigo-200",
  completed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  refused_rbac: "bg-rose-50 text-rose-800 border-rose-200",
  rejected: "bg-slate-100 text-slate-600 border-slate-200",
};

type AuditRow = {
  id?: string;
  ts?: string;
  action?: string;
  role?: string | null;
  allowed?: boolean;
  detail?: Record<string, unknown>;
};

function StatusPill({ stage, label }: { stage: string; label: string }) {
  return (
    <span
      className={`inline-flex items-center border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
        STAGE_STYLES[stage] || "border-slate-200 bg-slate-50 text-slate-600"
      }`}
    >
      {label}
    </span>
  );
}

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="eyebrow text-eco-teal">My Facility Tracker</p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal-deep sm:text-3xl">
            {facility ? facility.facilityName : "Operational ticket board"}
          </h1>
          <p className="mt-2 max-w-3xl text-[15px] leading-[1.55] text-slate-600">
            Live board for burnout alerts, patient-load swaps, expiring supply transfers, and
            intercepted POs. Syncs with n8n approval callbacks via polling (every 4s). Ledger
            persists to Neon when configured, with in-memory fallback.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex min-h-[38px] items-center gap-2 border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
            <input
              type="checkbox"
              checked={filterIso}
              onChange={(e) => setFilterIso(e.target.checked)}
              disabled={!facility}
            />
            Facility ISO3 only
          </label>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex min-h-[38px] items-center gap-1.5 border border-slate-200 bg-white px-3.5 py-1.5 text-[13px] font-medium text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <Link
            href="/app/autopilot"
            className="inline-flex min-h-[38px] items-center gap-1.5 bg-reflow-teal px-4 py-1.5 text-[13px] font-semibold text-white hover:bg-reflow-teal-deep"
          >
            Run Autopilot
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <span className="eyebrow inline-flex items-center gap-1.5 border border-eco-teal/30 bg-eco-teal/10 px-2.5 py-1 text-eco-teal">
          <Radio className="h-3.5 w-3.5" />
          Polling live
        </span>
        <span
          className={`eyebrow inline-flex items-center border px-2.5 py-1 ${
            ledgerMode === "neon"
              ? "border-indigo-200 bg-indigo-50 text-indigo-800"
              : "border-slate-200 bg-white text-slate-600"
          }`}
        >
          Ledger: {ledgerMode === "neon" ? "Neon" : "memory"}
        </span>
        {lastPolled && (
          <span className="font-mono text-xs tabular-nums">
            Last sync {new Date(lastPolled).toLocaleTimeString()}
          </span>
        )}
        <span className="font-mono text-xs">Active role: {ROLE_SHORT_LABELS[role]}</span>
      </div>

      {/* Flush 6-column KPI stage grid */}
      <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 border border-slate-200 bg-white sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
        {STAGE_ORDER.map((stage) => (
          <div key={stage} className="px-4 py-3.5">
            <p className="eyebrow text-slate-400">
              {stage === "refused_rbac"
                ? "Refused - RBAC"
                : stage === "approved_in_transit"
                  ? "In Transit"
                  : stage.replaceAll("_", " ")}
            </p>
            <p className="metric-num mt-1.5 text-2xl text-reflow-teal-deep">{counts[stage] || 0}</p>
          </div>
        ))}
      </div>

      {error && (
        <p className="border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading tickets…
        </div>
      ) : tickets.length === 0 ? (
        <div className="border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Ticket className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 font-display text-base font-bold text-reflow-teal-deep">
            No active tickets yet
          </p>
          <p className="mt-1 text-[15px] text-slate-500">
            Run Autopilot workflows or a supply PO test to populate the board.
          </p>
          <Link
            href="/app/autopilot"
            className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-reflow-teal hover:underline"
          >
            Open Autopilot →
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Ticket</th>
                <th className="px-4 py-3 font-medium">Kind</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Updated</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tickets.map((ticket) => {
                const stage = ticket.ui_stage || "awaiting_approval";
                const label = ticket.ui_stage_label || stage;
                const busy = busyId === ticket.ticket_id;
                return (
                  <tr key={ticket.ticket_id} className="align-top hover:bg-mist/30">
                    <td className="px-4 py-3.5">
                      <p className="font-mono text-xs text-slate-400 tabular-nums">
                        {ticket.ticket_id}
                      </p>
                      <p className="mt-0.5 max-w-md font-semibold text-reflow-teal-deep">
                        {ticket.summary}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                        {ticket.iso3} · {ticket.workflow_id}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-medium text-slate-600">
                      {ticket.kind || ticket.workflow_id}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusPill stage={stage} label={label} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {ROLE_SHORT_LABELS[ticket.required_role as Role] || ticket.required_role}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-500 tabular-nums">
                      {ticket.decided_at
                        ? new Date(ticket.decided_at).toLocaleString()
                        : ticket.created_at
                          ? new Date(ticket.created_at).toLocaleString()
                          : "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        {(stage === "triggered" ||
                          stage === "awaiting_approval" ||
                          stage === "refused_rbac") && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void decide(ticket, true)}
                              className="bg-reflow-teal px-3 py-1.5 text-xs font-semibold text-white hover:bg-reflow-teal-deep disabled:opacity-50"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void decide(ticket, false)}
                              className="border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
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
                            className="inline-flex items-center gap-1 border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark completed
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {refusedRows.length > 0 && (
        <div className="border border-rose-200 bg-rose-50/40 p-5">
          <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-rose-800">
            <ShieldAlert className="h-4 w-4" />
            Recent Refused - RBAC (audit)
          </h2>
          <ul className="mt-3 space-y-2">
            {refusedRows.slice(0, 8).map((row) => (
              <li key={String(row.id)} className="font-mono text-xs text-rose-900/80 tabular-nums">
                <span>{String(row.detail?.ticket_id || "—")}</span>
                {" · "}
                {row.action} · role {row.role || "—"} ·{" "}
                {row.ts ? new Date(row.ts).toLocaleString() : ""}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
