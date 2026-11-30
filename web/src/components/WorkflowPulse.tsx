"use client";

import Link from "next/link";
import type { ReactNode, SVGProps } from "react";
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

const STAGES: {
  id: StageId;
  label: string;
  hint: string;
  href: string;
  icon: (props: SVGProps<SVGSVGElement>) => ReactNode;
}[] = [
  {
    id: "detect",
    label: "Spot",
    hint: "Pressure",
    href: "/app/radar",
    icon: IconDetect,
  },
  {
    id: "dispatch",
    label: "Send",
    hint: "Alert",
    href: "/app/activity",
    icon: IconDispatch,
  },
  {
    id: "approval",
    label: "Decide",
    hint: "Yes / no",
    href: "/app",
    icon: IconApproval,
  },
  {
    id: "receipt",
    label: "Record",
    hint: "Savings",
    href: "/app/receipts",
    icon: IconReceipt,
  },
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
            <p className="text-base font-semibold text-slate-900">How work moves</p>
            <p className="text-sm text-slate-500">
              Spot pressure → send an alert → decide → keep a receipt
            </p>
          </div>
        </div>
        <p className="inline-flex items-center gap-1.5 text-sm text-slate-500">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              live ? "bg-[#0F8A7A]" : "bg-slate-300",
              live && pulse.current !== null ? "animate-pulse" : "",
            )}
            aria-hidden
          />
          {ready ? (live ? "Emails go out live" : "Running locally for this demo") : "Checking…"}
        </p>
      </div>

      <ol className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STAGES.map((stage) => {
          const state = pulse.states[stage.id];
          const isCurrent = pulse.current === stage.id;
          const Icon = stage.icon;
          return (
            <li key={stage.id} className="min-w-0">
              <Link
                href={stage.href}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "group flex h-full flex-col items-center gap-2 rounded-2xl border px-2 py-3 text-center transition-all",
                  isCurrent &&
                    "border-[#0F8A7A]/35 bg-[#E7F4F2] shadow-[0_0_0_3px_rgba(15,138,122,0.12)]",
                  !isCurrent && state === "done" && "border-[#0F8A7A]/20 bg-[#F4FAF9]",
                  !isCurrent && state === "idle" && "border-slate-200/80 bg-slate-50/60 hover:bg-white",
                  !isCurrent && state !== "idle" && "hover:border-[#0F8A7A]/30",
                )}
              >
                <span
                  className={cn(
                    "relative flex h-11 w-11 items-center justify-center rounded-[0.9rem] border shadow-sm transition-transform group-hover:-translate-y-0.5",
                    state === "done" && "border-[#0F8A7A]/25 bg-[#0F8A7A] text-white",
                    state === "active" && "border-[#0F8A7A]/40 bg-white text-[#0F8A7A]",
                    state === "idle" && "border-slate-200 bg-white text-slate-400",
                    isCurrent && "ring-2 ring-[#0F8A7A]/20",
                  )}
                  aria-hidden
                >
                  <Icon className="h-5 w-5" />
                  {state === "done" ? (
                    <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white text-[#0F8A7A] shadow-sm ring-1 ring-[#0F8A7A]/20">
                      <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" aria-hidden>
                        <path
                          d="M2.5 6.2 4.8 8.5 9.5 3.5"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  ) : null}
                </span>
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block truncate text-sm font-semibold",
                      isCurrent
                        ? "text-[#0F8A7A]"
                        : state === "done"
                          ? "text-slate-800"
                          : "text-slate-500",
                    )}
                  >
                    {stage.label}
                  </span>
                  <span className="mt-0.5 block truncate text-sm text-slate-400">
                    {stage.hint}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>

      <p className="mt-2 text-base leading-relaxed text-slate-500">{pulse.caption}</p>
    </section>
  );
}

/** n8n-like “Schedule / Watchdog” pulse — listening for strain. */
function IconDetect(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      <path
        d="M12 5.2a6.8 6.8 0 0 1 6.8 6.8M12 2.5A9.5 9.5 0 0 1 21.5 12"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M12 5.2a6.8 6.8 0 0 0-6.8 6.8M12 2.5A9.5 9.5 0 0 0 2.5 12"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}

/** n8n-like Webhook node — outbound dispatch handoff. */
function IconDispatch(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <path
        d="M7.5 8.2 4.2 12l3.3 3.8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16.5 8.2 19.8 12l-3.3 3.8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.2 5.5 13.8 18.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="1.35" fill="currentColor" />
    </svg>
  );
}

/** Gmail / human sign-off — envelope with approval check. */
function IconApproval(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <rect
        x="3.5"
        y="5.5"
        width="17"
        height="13"
        rx="2.2"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="m4.4 7.2 7.6 5.4 7.6-5.4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m14.2 14.6 1.7 1.7 3.2-3.4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Receipt / ledger document node. */
function IconReceipt(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <path
        d="M7.2 3.8h7.1L18.8 8.3v11.3a1.6 1.6 0 0 1-1.6 1.6H7.2a1.6 1.6 0 0 1-1.6-1.6V5.4a1.6 1.6 0 0 1 1.6-1.6Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M14.2 3.9V8.4h4.5" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M8.6 12h6.8M8.6 15.2h4.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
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

  // Pending tickets win over stale audit (many approval events omit iso3).
  const approvalDone = !awaiting && (hasApproval || hasReceipt);
  const states: Record<StageId, StageState> = {
    detect: hasDetect || hasDispatch || awaiting || approvalDone || hasReceipt ? "done" : "active",
    dispatch: hasDispatch || awaiting || approvalDone || hasReceipt ? "done" : hasDetect ? "active" : "idle",
    approval: approvalDone ? "done" : awaiting ? "active" : hasDispatch ? "active" : "idle",
    receipt: hasReceipt ? "done" : approvalDone ? "active" : "idle",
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
    return "Watching this hospital for pressure. When something needs a decision, it appears here.";
  }
  if (current === "dispatch") {
    return "An alert is on its way to the hospital lead by email.";
  }
  if (current === "approval") {
    if (awaiting && waitingTicket?.summary) {
      return "Waiting for someone to say yes or no — here, or in the email.";
    }
    return "Waiting for someone to say yes or no — here, or in the email.";
  }
  if (current === "receipt" && hasReceipt) {
    return "Done. The savings receipt shows the money, power, water, and carbon kept.";
  }
  if (current === "receipt") {
    return "Approved. Next we write the savings receipt.";
  }
  return "Quiet for now. When a decision appears above, say yes or no.";
}
