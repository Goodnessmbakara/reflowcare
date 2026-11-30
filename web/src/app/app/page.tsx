"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { DecisionRow } from "@/components/brand/DecisionCard";
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader } from "@/components/brand/PageStates";
import { WorkflowPulse } from "@/components/WorkflowPulse";
import { api } from "@/lib/api";
import { dedupePendingTickets, pending, ticketDecision, ticketRole } from "@/lib/decisions";
import { useRole } from "@/lib/role-context";
import { useSite } from "@/lib/site-context";
import { snapshotCountryName, snapshotSystemsForCountry } from "@/lib/snapshot-data";
import type { FacilityTicket } from "@/lib/types";

export default function TodayPage() {
  const { requireRole } = useRole();
  const { site } = useSite();
  const reduce = useReducedMotion();
  const [tickets, setTickets] = useState<FacilityTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [focus, setFocus] = useState(0);
  const [snoozed, setSnoozed] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    const iso3 = site.iso3 || undefined;
    try {
      const rows = await api.tickets(iso3 ? { iso3 } : undefined);
      setTickets(rows);
      setError(null);
    } catch (err) {
      // One quiet retry — Neon / Fly cold starts can fail the first hit.
      try {
        await new Promise((resolve) => window.setTimeout(resolve, 600));
        const rows = await api.tickets(iso3 ? { iso3 } : undefined);
        setTickets(rows);
        setError(null);
      } catch (retryErr) {
        setError(retryErr instanceof Error ? retryErr.message : "Approvals did not load.");
      }
    } finally {
      setLoading(false);
    }
  }, [site.iso3]);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => void refresh(), 4000);
    return () => window.clearInterval(id);
  }, [refresh]);

  const rows = useMemo(() => {
    const waiting = tickets.filter(
      (ticket) => pending(ticket) && !snoozed.includes(ticket.ticket_id),
    );
    return dedupePendingTickets(waiting);
  }, [snoozed, tickets]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)) return;
      if (event.key === "j" || event.key === "J") {
        setFocus((value) => Math.min(rows.length - 1, value + 1));
      } else if (event.key === "k" || event.key === "K") {
        setFocus((value) => Math.max(0, value - 1));
      } else if (event.key === "Enter" && rows[focus]) {
        event.preventDefault();
        void decide(rows[focus], true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function decide(ticket: FacilityTicket, approved: boolean) {
    const needed = ticket.required_role || ticketRole(ticket.workflow_id);
    const label = `${approved ? "Approve" : "Decline"} ${ticket.kind || "decision"}`;
    if (!requireRole(needed, label)) return;
    setBusyId(ticket.ticket_id);
    try {
      await api.webhook({
        ticket_id: ticket.ticket_id,
        approved,
        role: needed,
        actor: "command-center",
        channel: "ui",
        required_role: needed,
      });
      toast(approved ? "Approved" : "Declined", {
        description: ticket.summary,
        action: approved
          ? { label: "Receipts", onClick: () => (window.location.href = "/app/receipts") }
          : undefined,
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? "That decision did not save." : "That decision did not save.");
    } finally {
      setBusyId(null);
    }
  }

  const regionCount = snapshotSystemsForCountry(site.iso3).length;
  const countryName = snapshotCountryName(site.iso3);
  const networkLabel =
    regionCount > 0
      ? `Looking at ${countryName} (${regionCount} hospital regions)`
      : `Looking at ${countryName}`;

  const count = error
    ? "We could not refresh the decision list just now."
    : rows.length === 0
      ? "Your desk is clear for now."
      : rows.length === 1
        ? "One decision is waiting for your yes or no."
        : `${rows.length} decisions are waiting for your yes or no.`;

  return (
    <div>
      <PageHeader title="Today" lede={count} />
      <WorkflowPulse className="mb-6" />
      {site.systemCode || site.iso3 ? (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-[#0F8A7A]/20 bg-[#E7F4F2]/60 px-4 py-3">
          <p className="min-w-0 flex-1 text-base text-slate-700">{networkLabel}.</p>
          <Link
            href="/app/radar"
            className="inline-flex shrink-0 items-center rounded-full bg-[#0F8A7A] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0c7366]"
          >
            Change country
          </Link>
        </div>
      ) : null}

      {loading ? <LoadingBlock label="Loading today’s decisions…" /> : null}
      {!loading && error ? (
        <ErrorBlock
          message={`Approvals did not load${error && error !== "Approvals did not load." ? ` — ${error}` : "."}`}
          onRetry={() => {
            setLoading(true);
            void refresh();
          }}
        />
      ) : null}
      {!loading && !error && rows.length === 0 ? (
        <EmptyBlock
          title="Nothing needs you yet"
          lede="When a hospital is short of medicine, or patients are waiting too long, the ask appears here. One click to approve or decline."
        />
      ) : null}

      <div className="space-y-4">
        <AnimatePresence initial={false}>
          {!loading && !error
            ? rows.map((ticket, index) => {
                const decision = ticketDecision(ticket);
                return (
                  <motion.div
                    key={ticket.ticket_id}
                    layout
                    exit={reduce ? undefined : { opacity: 0, height: 0 }}
                    transition={{ duration: reduce ? 0 : 0.3, ease: "easeOut" }}
                  >
                    <DecisionRow
                      decision={decision}
                      focused={index === focus}
                      primary={index === focus}
                      busy={busyId === ticket.ticket_id}
                      approveLabel={
                        ticket.workflow_id === "po_blocker"
                          ? "Yes, cancel the order"
                          : ticket.workflow_id === "paired_swap"
                            ? "Yes, move the patients"
                            : ticket.workflow_id === "watchdog"
                              ? "Yes, send the alert"
                              : ticket.workflow_id === "supply_swap"
                                ? "Yes, move the medicine"
                                : "Approve"
                      }
                      onFocus={() => setFocus(index)}
                      onApprove={() => void decide(ticket, true)}
                      onDecline={() => void decide(ticket, false)}
                      onSnooze={() => setSnoozed((current) => [...current, ticket.ticket_id])}
                    />
                  </motion.div>
                );
              })
            : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
