"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { DecisionRow } from "@/components/brand/DecisionCard";
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader } from "@/components/brand/PageStates";
import { api } from "@/lib/api";
import { pending, ticketDecision, ticketRole } from "@/lib/decisions";
import { useRole } from "@/lib/role-context";
import { useSite } from "@/lib/site-context";
import type { FacilityTicket } from "@/lib/types";

export default function TodayPage() {
  const { role, requireRole } = useRole();
  const { site } = useSite();
  const reduce = useReducedMotion();
  const [tickets, setTickets] = useState<FacilityTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [focus, setFocus] = useState(0);
  const [snoozed, setSnoozed] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    try {
      const rows = await api.tickets(site.systemCode ? { iso3: site.iso3 } : undefined);
      setTickets(rows);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? "Approvals did not load." : "Approvals did not load.");
    } finally {
      setLoading(false);
    }
  }, [site.iso3, site.systemCode]);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => void refresh(), 4000);
    return () => window.clearInterval(id);
  }, [refresh]);

  const rows = useMemo(
    () => tickets.filter((ticket) => pending(ticket) && !snoozed.includes(ticket.ticket_id)),
    [snoozed, tickets],
  );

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
    if (!requireRole(needed, label)) {
      try {
        await api.webhook({
          ticket_id: ticket.ticket_id,
          approved: false,
          role,
          actor: "command-center",
          channel: "ui",
          required_role: needed,
        });
      } catch {
        /* 403 is written to the audit ledger */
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

  const count =
    rows.length === 0
      ? "No approvals waiting."
      : `${rows.length} ${rows.length === 1 ? "decision needs" : "decisions need"} your approval`;

  return (
    <div>
      <PageHeader title="Today" lede={count} />
      {site.systemCode ? (
        <p className="mb-6 text-sm text-muted">
          Filtered to {site.name || site.systemCode}.{" "}
          <Link href="/app/radar" className="font-semibold text-action">
            Change hospital
          </Link>
        </p>
      ) : null}
      <p className="mb-6 text-xs text-muted">J and K move the row. Enter approves it.</p>

      {loading ? <LoadingBlock label="Loading approvals…" /> : null}
      {!loading && error ? <ErrorBlock message={error} onRetry={() => void refresh()} /> : null}
      {!loading && !error && rows.length === 0 ? (
        <EmptyBlock
          title="No approvals waiting. Radar is clear."
          lede="When a robot emails a move, it lands here for one click."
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
                        ticket.workflow_id === "po_blocker" ? "Approve PO block" : "Approve"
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
