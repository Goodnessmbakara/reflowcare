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
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
        STAGE_STYLES[stage] || "bg-slate-50 text-slate-600 border-slate-200"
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
    map.refused_rbac = (map.refused_rbac || 0) + refusedRows.filter((r) => {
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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-eco-teal">
            My Facility Tracker
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-reflow-teal-deep sm:text-3xl">
            {facility ? facility.facilityName : "Operational ticket board"}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Live board for burnout alerts, patient-load swaps, expiring supply transfers, and
            intercepted POs. Syncs with n8n approval callbacks via polling (every 4s). Ledger
            persists to Neon when configured, with in-memory fallback.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600">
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
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <Link
            href="/app/autopilot"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-reflow-teal px-3 py-1.5 text-xs font-bold text-white hover:bg-reflow-teal-deep"
          >
            Run Autopilot
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-eco-teal/30 bg-eco-teal/10 px-2.5 py-1 font-semibold text-eco-teal">
          <Radio className="h-3.5 w-3.5" />
          Polling live
        </span>
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-1 font-semibold ${
            ledgerMode === "neon"
              ? "border-indigo-200 bg-indigo-50 text-indigo-800"
              : "border-slate-200 bg-slate-50 text-slate-600"
          }`}
        >
          Ledger: {ledgerMode === "neon" ? "Neon" : "memory"}
        </span>
        {lastPolled && <span>Last sync {new Date(lastPolled).toLocaleTimeString()}</span>}
        <span>Active role: {ROLE_SHORT_LABELS[role]}</span>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {STAGE_ORDER.map((stage) => (
          <div key={stage} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
              {stage === "refused_rbac"
                ? "Refused - RBAC"
                : stage === "approved_in_transit"
                  ? "In Transit"
                  : stage.replaceAll("_", " ")}
            </p>
            <p className="metric-num mt-1 text-xl text-reflow-teal-deep">{counts[stage] || 0}</p>
          </div>
        ))}
      </div>

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading tickets…
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-mist/40 px-5 py-10 text-center">
          <Ticket className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-reflow-teal-deep">No active tickets yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Run Autopilot workflows or a supply PO test to populate the board.
          </p>
          <Link
            href="/app/autopilot"
            className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-reflow-teal hover:underline"
          >
            Open Autopilot →
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-bold">Ticket</th>
                <th className="px-4 py-3 font-bold">Kind</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold">Role</th>
                <th className="px-4 py-3 font-bold">Updated</th>
                <th className="px-4 py-3 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => {
                const stage = ticket.ui_stage || "awaiting_approval";
                const label = ticket.ui_stage_label || stage;
                const busy = busyId === ticket.ticket_id;
                return (
                  <tr key={ticket.ticket_id} className="border-b border-slate-50 align-top">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs text-slate-400">{ticket.ticket_id}</p>
                      <p className="mt-0.5 max-w-xs font-semibold text-reflow-teal-deep">
                        {ticket.summary}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {ticket.iso3} · {ticket.workflow_id}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-600">
                      {ticket.kind || ticket.workflow_id}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill stage={stage} label={label} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {ROLE_SHORT_LABELS[ticket.required_role as Role] || ticket.required_role}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {ticket.decided_at
                        ? new Date(ticket.decided_at).toLocaleString()
                        : ticket.created_at
                          ? new Date(ticket.created_at).toLocaleString()
                          : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {(stage === "triggered" || stage === "awaiting_approval" || stage === "refused_rbac") && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void decide(ticket, true)}
                              className="rounded-lg bg-reflow-teal px-2.5 py-1 text-[11px] font-bold text-white disabled:opacity-50"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void decide(ticket, false)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 disabled:opacity-50"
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
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3 w-3" />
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
        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-rose-800">
            <ShieldAlert className="h-4 w-4" />
            Recent Refused - RBAC (audit)
          </h2>
          <ul className="mt-3 space-y-2">
            {refusedRows.slice(0, 8).map((row) => (
              <li key={String(row.id)} className="text-xs text-rose-900/80">
                <span className="font-mono">{String(row.detail?.ticket_id || "—")}</span>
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
