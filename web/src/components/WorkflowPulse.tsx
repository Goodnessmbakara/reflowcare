"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { api } from "@/lib/api";
import type { AuditEvent } from "@/lib/models";
import { pending } from "@/lib/decisions";
import { useSite } from "@/lib/site-context";
import type { FacilityTicket } from "@/lib/types";
import { cn } from "@/lib/utils";

type StageId = "detect" | "dispatch" | "approval" | "receipt";
type StageState = "idle" | "active" | "done";

const STAGES: { id: StageId; label: string; href: string }[] = [
  { id: "detect", label: "Detect", href: "/app/radar" },
  { id: "dispatch", label: "Dispatch", href: "/app/activity" },
  { id: "approval", label: "Approval", href: "/app" },
  { id: "receipt", label: "Receipt", href: "/app/receipts" },
];

const DISPATCH_ACTIONS = new Set([
  "automations.run",
  "watchdog.scan",
  "swap.dispatch",
  "po.test",
  "rescue.run",
]);

export function WorkflowPulse({ className }: { className?: string }) {
  const { site } = useSite();
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [tickets, setTickets] = useState<FacilityTicket[]>([]);
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    try {
      const [audit, ticketRows, status] = await Promise.all([
        api.audit(40).catch(() => [] as AuditEvent[]),
        api.tickets(site.iso3 ? { iso3: site.iso3 } : undefined).catch(() => [] as FacilityTicket[]),
        api.n8nStatus().catch(() => ({ live_configured: false })),
      ]);
      setEvents(audit as AuditEvent[]);
      setTickets(ticketRows);
      setLive(Boolean((status as { live_configured?: boolean }).live_configured));
    } finally {
      setReady(true);
    }
  }, [site.iso3]);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), 6000);
    return () => window.clearInterval(id);
  }, [load]);

  const pulse = useMemo(
    () => derivePulse(events, tickets, site.iso3),
    [events, tickets, site.iso3],
  );

  return (
    <section
      className={cn(
        "rounded-2xl border border-slate-200/70 bg-white px-4 py-3 sm:px-5",
        className,
      )}
      aria-label="Workflow pulse"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Logo variant="mark" className="h-6 w-6" />
          <div>
            <p className="text-sm font-semibold text-slate-900">Workflow pulse</p>
            <p className="text-xs text-slate-500">
              Reflowcare → n8n → hospital lead → receipt
            </p>
          </div>
        </div>
        <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              live ? "bg-[#0F8A7A]" : "bg-slate-300",
              live && pulse.current !== null ? "animate-pulse" : "",
            )}
            aria-hidden
          />
          {ready ? (live ? "n8n webhooks live" : "local dual-mode") : "Checking path…"}
        </p>
      </div>

      <ol className="mt-3 grid grid-cols-4 gap-1 sm:gap-2">
        {STAGES.map((stage, index) => {
          const state = pulse.states[stage.id];
          const isCurrent = pulse.current === stage.id;
          return (
            <li key={stage.id} className="min-w-0">
              <Link
                href={stage.href}
                className={cn(
                  "block rounded-xl px-1.5 py-2 text-center transition-colors sm:px-2",
                  isCurrent ? "bg-[#E7F4F2]" : "hover:bg-slate-50",
                )}
              >
                <span className="relative mx-auto flex h-2.5 w-full max-w-[4.5rem] items-center justify-center">
                  {index > 0 ? (
                    <span
                      className={cn(
                        "absolute right-1/2 left-[-50%] top-1/2 h-px -translate-y-1/2",
                        state !== "idle" || pulse.states[STAGES[index - 1].id] === "done"
                          ? "bg-[#0F8A7A]/50"
                          : "bg-slate-200",
                      )}
                      aria-hidden
                    />
                  ) : null}
                  <span
                    className={cn(
                      "relative z-[1] h-2.5 w-2.5 rounded-full border-2",
                      state === "done" && "border-[#0F8A7A] bg-[#0F8A7A]",
                      state === "active" && "border-[#0F8A7A] bg-white",
                      state === "idle" && "border-slate-300 bg-white",
                      isCurrent && "animate-pulse shadow-[0_0_0_3px_rgba(15,138,122,0.18)]",
                    )}
                    aria-hidden
                  />
                </span>
                <span
                  className={cn(
                    "mt-1.5 block truncate text-[11px] font-semibold sm:text-xs",
                    isCurrent ? "text-[#0F8A7A]" : state === "done" ? "text-slate-800" : "text-slate-400",
                  )}
                >
                  {stage.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>

      <p className="mt-2 text-xs leading-relaxed text-slate-500">{pulse.caption}</p>
    </section>
  );
}

function derivePulse(events: AuditEvent[], tickets: FacilityTicket[], iso3: string) {
  const scopedEvents = events.filter((event) => {
    const eventIso = String(event.detail?.iso3 || "");
    return !eventIso || !iso3 || eventIso === iso3;
  });
  const scopedTickets = tickets.filter((ticket) => !iso3 || ticket.iso3 === iso3);

  const hasDetect = scopedEvents.some(
    (event) =>
      event.action === "watchdog.scan" ||
      event.action === "automations.run" ||
      event.action === "rescue.run",
  );
  const hasDispatch = scopedEvents.some(
    (event) => event.allowed !== false && DISPATCH_ACTIONS.has(event.action || ""),
  );
  const awaiting = scopedTickets.some((ticket) => pending(ticket));
  const hasApproval = scopedEvents.some(
    (event) =>
      (event.action === "n8n.approval" ||
        event.action === "supply.swap_approve" ||
        event.action === "simulate.commit") &&
      event.allowed !== false,
  );
  const hasReceipt = scopedEvents.some(
    (event) => event.action === "receipt.issue" && event.allowed !== false,
  );

  const states: Record<StageId, StageState> = {
    detect: hasDetect || hasDispatch || awaiting || hasApproval || hasReceipt ? "done" : "active",
    dispatch: hasDispatch || awaiting || hasApproval || hasReceipt ? "done" : hasDetect ? "active" : "idle",
    approval: hasApproval || hasReceipt ? "done" : awaiting ? "active" : hasDispatch ? "active" : "idle",
    receipt: hasReceipt ? "done" : hasApproval ? "active" : "idle",
  };

  // Prefer the furthest incomplete stage as the live beat.
  let current: StageId | null = null;
  for (const stage of STAGES) {
    if (states[stage.id] === "active") current = stage.id;
  }
  if (!current && states.receipt === "done") current = "receipt";

  const caption = captionFor(current, awaiting, hasReceipt, scopedTickets.find((ticket) => pending(ticket)));

  return { states, current, caption };
}

function captionFor(
  current: StageId | null,
  awaiting: boolean,
  hasReceipt: boolean,
  waitingTicket?: FacilityTicket,
) {
  if (current === "detect") {
    return "Listening for strain. When Radar fires, Reflowcare opens a ticket and hands it to n8n.";
  }
  if (current === "dispatch") {
    return "Alert packaged. n8n (or local dual-mode) is carrying it to the hospital lead.";
  }
  if (current === "approval") {
    if (awaiting && waitingTicket?.summary) {
      return `Waiting on approval — ${waitingTicket.summary}`;
    }
    return "Human decision next. Approve in Today, or via the signed n8n link.";
  }
  if (current === "receipt" && hasReceipt) {
    return "Loop closed. Money, electricity, water, and CO₂ are on the savings receipt.";
  }
  if (current === "receipt") {
    return "Approval landed. Issuing the savings receipt closes the loop.";
  }
  return "Robots are quiet for this hospital. Dispatch from Activity to start a loop.";
}
