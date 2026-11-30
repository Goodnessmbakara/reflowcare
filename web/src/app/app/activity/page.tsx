"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader } from "@/components/brand/PageStates";
import { WorkflowPulse } from "@/components/WorkflowPulse";
import { api } from "@/lib/api";
import { when } from "@/lib/format";
import type { AuditEvent } from "@/lib/models";
import { useAssumptions } from "@/lib/assumptions-context";
import { useRole } from "@/lib/role-context";
import { useSite } from "@/lib/site-context";
import { ROLE_LABELS, type Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const COPY: Record<string, { label: string; href: string }> = {
  "automations.run": { label: "Automations started", href: "/app" },
  "n8n.approval": { label: "Approval received", href: "/app" },
  "watchdog.scan": { label: "Alert sent", href: "/app/radar" },
  "swap.dispatch": { label: "Patient-move alert sent", href: "/app/moves" },
  "po.test": { label: "Purchase order checked", href: "/app/rescue" },
  "supply.swap_approve": { label: "Medicine rescue approved", href: "/app/rescue" },
  "simulate.commit": { label: "Patient move approved", href: "/app/moves" },
  "receipt.issue": { label: "Receipt issued", href: "/app/receipts" },
  "rescue.run": { label: "Savings estimate prepared", href: "/app/receipts" },
  "ticket.complete": { label: "Move completed", href: "/app/moves" },
  "auth.demo": { label: "Hospital dashboard opened", href: "/app" },
  "auth.login": { label: "Signed in", href: "/app" },
  "auth.logout": { label: "Signed out", href: "/" },
};

function labelFor(action?: string) {
  if (!action) return { label: "Event", href: "/app" };
  if (COPY[action]) return COPY[action];
  const plain = action
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  return { label: plain || "Event", href: "/app" };
}

export default function ActivityPage() {
  const { site } = useSite();
  const { role } = useRole();
  const { assumptions } = useAssumptions();
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [mode, setMode] = useState<string>("local_fallback");
  const [kind, setKind] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [audit, status] = await Promise.all([
        api.audit(80),
        api.n8nStatus().catch(() => ({ mode: "local_fallback" })),
      ]);
      setEvents(audit as AuditEvent[]);
      const live = Boolean((status as { live_configured?: boolean }).live_configured);
      setMode(live ? "emails go out live" : "running locally for this demo");
      setError(null);
    } catch {
      setError("Automations did not load.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), 8000);
    return () => window.clearInterval(id);
  }, [load]);

  const rows = useMemo(() => {
    return events.filter((event) => {
      if (kind !== "all" && event.action !== kind) return false;
      const iso = String(event.detail?.iso3 || "");
      if (iso && iso !== site.iso3) return false;
      return true;
    });
  }, [events, kind, site.iso3]);

  async function dispatch() {
    setBusy(true);
    try {
      const result = (await api.automations(site.iso3, role, assumptions)) as {
        receipt_id?: string;
        mode?: string;
      };
      toast("Automations started", {
        description: result.receipt_id
          ? `Receipt ${result.receipt_id} is ready. Check Today for new decisions.`
          : "Check Today for new decisions.",
      });
      await load();
    } catch {
      setError("That run did not finish. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resend(event: AuditEvent) {
    setBusy(true);
    try {
      const action = event.action || "";
      if (action.includes("watchdog") || action === "automations.run") {
        await api.n8nWatchdog(site.iso3);
      } else if (action.includes("swap") || action.includes("simulate")) {
        await api.n8nPairedSwap({ iso3: site.iso3, role, assumptions, dispatch_n8n: true });
      } else if (action.includes("po") || action.includes("supply")) {
        await api.poTest({
          region: String(event.detail?.region || `${site.iso3}-R02`),
          sku: "surgical_kit",
          qty: 500,
          role,
          iso3: site.iso3,
          assumptions,
          dispatch_n8n: true,
        });
      } else {
        await api.n8nCfoReceipt({ iso3: site.iso3, role, assumptions, dispatch_n8n: true });
      }
      toast("Alert resent", { description: "Check Today for the new decision." });
      await load();
    } catch {
      setError("Resend failed. The hospital lead was not emailed.");
    } finally {
      setBusy(false);
    }
  }

  const failed = rows.some((event) => event.allowed === false);

  return (
    <div>
      <PageHeader
        title="Automations"
        lede="A quiet log of what was sent, who received it, and which approvals came back. Think of it as the paper trail for the day."
      />
      <WorkflowPulse className="mb-8" />
      <p className="mb-4 text-base text-muted">
        How messages leave the system: {mode}.
      </p>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <label className="block w-full max-w-xs">
          <span className="text-sm font-semibold text-muted">What happened</span>
          <select className="field mt-2" value={kind} onChange={(event) => setKind(event.target.value)}>
            <option value="all">All events</option>
            {Object.entries(COPY).map(([id, item]) => (
              <option key={id} value={id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        {!loading && !error && rows.length > 0 && !failed ? (
          <button
            type="button"
            className="pb-2.5 text-sm font-semibold text-action"
            onClick={() => void dispatch()}
            disabled={busy}
          >
            {busy ? "Starting…" : "Run again"}
          </button>
        ) : null}
      </div>

      {loading ? <LoadingBlock label="Loading automations…" /> : null}
      {!loading && error ? <ErrorBlock message={error} onRetry={() => void load()} /> : null}
      {!loading && !error && rows.length === 0 ? (
        <div className="space-y-4">
          <EmptyBlock
            title="Nothing has run yet"
            lede="Start a run to send the usual hospital alerts for this country."
          />
          <Button onClick={() => void dispatch()} disabled={busy}>
            {busy ? "Starting…" : "Start automations"}
          </Button>
        </div>
      ) : null}

      {!loading && !error && rows.length > 0 ? (
        <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((event, index) => {
            const meta = labelFor(event.action);
            const failedRow = event.allowed === false;
            const who = recipient(event.action || "");
            return (
              <li
                key={event.id || `${event.action}-${index}`}
                className={cn(
                  "flex h-full flex-col rounded-2xl border bg-white p-5 shadow-sm",
                  failedRow ? "border-health-red/30" : "border-hairline",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm text-muted">{when(event.ts)}</p>
                  <span
                    className={cn(
                      "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                      failedRow ? "bg-health-red" : "bg-reflow-teal",
                    )}
                    aria-hidden
                  />
                </div>
                <p className="mt-3 text-base font-semibold text-ink">
                  {failedRow ? "Could not deliver" : meta.label}
                  {failedRow ? <span className="ml-2 text-watch">Needs attention</span> : null}
                </p>
                <p className="mt-2 text-base leading-relaxed text-ink">{payloadLine(event, who)}</p>
                <p className="mt-2 text-sm text-muted">
                  {event.role ? ROLE_LABELS[event.role as Role] || event.role : "Automation"} · {site.iso3}
                </p>
                <div className="mt-auto flex flex-wrap items-center gap-4 pt-4">
                  <Link href={meta.href} className="text-base font-semibold text-action">
                    Open decision
                  </Link>
                  {failedRow ? (
                    <Button onClick={() => void resend(event)} disabled={busy}>
                      Resend
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      ) : null}
    </div>
  );
}

function recipient(action: string) {
  if (action.includes("po") || action.includes("supply")) return "Chief Pharmacist";
  if (action.includes("receipt")) return "Health Authority CFO";
  return "Director of Nursing";
}

function payloadLine(event: AuditEvent, who: string) {
  const detail = event.detail || {};
  const summary = typeof detail.summary === "string" ? detail.summary : "";
  const ticket = typeof detail.ticket_id === "string" ? detail.ticket_id : "";
  const reason = typeof detail.reason === "string" ? detail.reason : "";
  if (event.allowed === false) {
    return `Could not reach ${who}${reason ? ` · ${reason.replaceAll("_", " ")}` : ""}.`;
  }
  if (event.action?.startsWith("auth.")) {
    return summary || "Someone opened this hospital dashboard.";
  }
  if (event.action === "receipt.issue") return `Receipt issued for ${who}.`;
  if (event.action === "n8n.approval") return `Approval received from ${who}${ticket ? ` · ${ticket}` : ""}.`;
  return `Alert to ${who}${summary ? ` — ${summary}` : ticket ? ` — ${ticket}` : ""}.`;
}
