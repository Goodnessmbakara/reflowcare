import type { DecisionModel } from "@/components/brand/DecisionCard";
import type { FacilityTicket, Role } from "@/lib/types";
import type { Strain } from "@/lib/models";

const TYPE: Record<string, string> = {
  paired_swap: "Patient move",
  supply_swap: "Medicine rescue",
  po_blocker: "Block PO",
  watchdog: "Burnout watch",
  cfo_receipt: "Receipt",
};

const ROLE_NEED: Record<string, Role> = {
  paired_swap: "ward_ops",
  watchdog: "ward_ops",
  supply_swap: "pharmacist",
  po_blocker: "pharmacist",
  cfo_receipt: "cfo",
};

export function ticketType(workflow?: string) {
  return TYPE[workflow || ""] || "Decision";
}

export function ticketRole(workflow?: string, fallback?: Role): Role {
  return ROLE_NEED[workflow || ""] || fallback || "ward_ops";
}

function moneyFrom(text: string) {
  const match = text.match(/£([\d,]+)/);
  if (!match) return null;
  return Number(match[1].replace(/,/g, ""));
}

export function ticketDecision(ticket: FacilityTicket): DecisionModel {
  const summary = ticket.summary || ticket.ticket_id;
  const payload = ticket.payload || {};
  const donor = String(payload.donor || "");
  const receiver = String(payload.receiver || "");
  const arrow = summary.split("·")[0]?.includes("→") ? summary.split("·")[0].trim() : "";
  const [fromRaw, toRaw] = arrow.includes("→") ? arrow.split("→").map((part) => part.trim()) : ["", ""];
  const code = summary.match(/[A-Z]{3}-R\d+/)?.[0];
  const metrics = (payload.metrics || {}) as Record<string, number>;
  const simulation = (payload.simulation || {}) as Record<string, number>;
  const eco = (simulation.eco || {}) as Record<string, number>;
  const money =
    typeof metrics.gbp_rescued === "number"
      ? metrics.gbp_rescued
      : typeof payload.gbp_protected === "number"
        ? Number(payload.gbp_protected)
        : moneyFrom(summary);
  const tone: Strain = ticket.workflow_id === "watchdog" ? "critical" : "watch";
  const kwhValue = typeof metrics.kwh === "number" ? metrics.kwh : eco.kwh;
  const literValue = typeof metrics.liters === "number" ? metrics.liters : eco.liters;
  const co2Value = typeof metrics.co2e_tonnes === "number" ? metrics.co2e_tonnes : null;

  return {
    id: ticket.ticket_id,
    type: ticket.kind || ticketType(ticket.workflow_id),
    tone,
    from: fromRaw || donor || code || ticket.iso3,
    to: toRaw || receiver || (ticket.workflow_id === "watchdog" ? "Director of Nursing" : "Sister hospital"),
    why: summary,
    savings: {
      money: money ?? 0,
      kwh: kwhValue ?? 0,
      liters: literValue ?? 0,
      co2: co2Value ?? 0,
    },
  };
}

export function pending(ticket: FacilityTicket) {
  const stage = ticket.ui_stage || ticket.status;
  return stage === "awaiting_approval" || stage === "triggered" || ticket.status === "pending_approval";
}
