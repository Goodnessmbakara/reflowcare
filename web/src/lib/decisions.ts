import type { DecisionModel } from "@/components/brand/DecisionCard";
import type { FacilityTicket, Role } from "@/lib/types";
import { ROLE_SHORT_LABELS } from "@/lib/types";
import { gbp } from "@/lib/format";
import type { Strain } from "@/lib/models";

const TYPE: Record<string, string> = {
  paired_swap: "Patient move",
  supply_swap: "Medicine rescue",
  po_blocker: "Block PO",
  watchdog: "Burnout alert",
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

/** Turn GBR-R02 into "Region 02"; leave already-human names alone. */
export function humanPlace(raw?: string | null): string {
  const value = (raw || "").trim();
  if (!value) return "";
  const region = value.match(/^[A-Z]{3}-R(\d+)$/i);
  if (region) return `Region ${Number(region[1])}`;
  if (/sister hospital/i.test(value)) return "Sister hospital";
  return value;
}

function placeCode(raw?: string | null): string | undefined {
  const value = (raw || "").trim();
  return /^[A-Z]{3}-R\d+$/i.test(value) ? value.toUpperCase() : undefined;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function plainCopy(input: {
  workflow: string;
  from: string;
  to: string;
  money: number | null;
  qty: number | null;
  sku: string | null;
  beds: number | null;
  weeks: number | null;
}): { headline: string; ask: string; showRoute: boolean } {
  const moneyLabel = input.money != null && input.money > 0 ? gbp(input.money) : null;
  const qtyLabel =
    input.qty != null && input.qty > 0
      ? `${input.qty.toLocaleString("en-GB")} ${input.sku || "items"}`
      : null;

  switch (input.workflow) {
    case "po_blocker":
      return {
        headline: "Stop a duplicate order",
        ask: qtyLabel
          ? `Another hospital already has surplus stock. Approve to cancel this ${qtyLabel} purchase${moneyLabel ? ` and save ${moneyLabel}` : ""}.`
          : `Another hospital already has these kits. Approve to cancel the purchase${moneyLabel ? ` and save ${moneyLabel}` : ""}.`,
        showRoute: true,
      };
    case "paired_swap": {
      const bedsBit =
        input.beds != null && input.beds > 0
          ? ` and free about ${input.beds.toLocaleString("en-GB")} beds`
          : "";
      const waitBit =
        input.weeks != null && input.weeks > 0
          ? `cut waits by about ${input.weeks.toFixed(1)} weeks`
          : "cut waits";
      return {
        headline: "Move patients",
        ask: `Shift load from ${input.from || "the busy site"} to ${input.to || "a quieter sister site"} to ${waitBit}${bedsBit}${moneyLabel ? `. Saves about ${moneyLabel}` : ""}.`,
        showRoute: true,
      };
    }
    case "supply_swap":
      return {
        headline: "Rescue expiring medicine",
        ask: `Move near-expiry stock from ${input.from || "a surplus shelf"} to ${input.to || "a busy ward"} before it is wasted${moneyLabel ? `. Saves about ${moneyLabel}` : ""}.`,
        showRoute: true,
      };
    case "watchdog":
      return {
        headline: "Staff strain warning",
        ask: "Approve so the nursing lead gets the 6-month burnout alert and can act before the ER crash.",
        showRoute: false,
      };
    case "cfo_receipt":
      return {
        headline: "Issue savings receipt",
        ask: `Approve to publish the money and carbon receipt${moneyLabel ? ` for about ${moneyLabel}` : ""}.`,
        showRoute: false,
      };
    default:
      return {
        headline: ticketType(input.workflow),
        ask: "Approve this hospital action, or decline it.",
        showRoute: Boolean(input.from || input.to),
      };
  }
}

export function ticketDecision(ticket: FacilityTicket): DecisionModel {
  const summary = ticket.summary || ticket.ticket_id;
  const payload = asRecord(ticket.payload);
  const metrics = asRecord(payload.metrics);
  const simulation = asRecord(payload.simulation);
  const eco = asRecord(simulation.eco);

  const donorRaw = String(payload.donor || "");
  const receiverRaw = String(payload.receiver || "");
  const arrow = summary.split("·")[0]?.includes("→") ? summary.split("·")[0].trim() : "";
  const [fromRaw, toRaw] = arrow.includes("→")
    ? arrow.split("→").map((part) => part.trim())
    : ["", ""];
  const code = summary.match(/[A-Z]{3}-R\d+/i)?.[0];

  const fromSource = fromRaw || donorRaw || code || "";
  const toSource =
    toRaw ||
    receiverRaw ||
    (ticket.workflow_id === "watchdog" ? "Nursing lead" : "Sister hospital");

  const from = humanPlace(fromSource) || ticket.iso3;
  const to = humanPlace(toSource) || "Sister hospital";
  const fromCode = placeCode(fromSource);
  const toCode = placeCode(toSource);

  const money =
    asNumber(metrics.gbp_rescued) ??
    asNumber(payload.gbp_protected) ??
    moneyFrom(summary);

  const kwhValue = asNumber(metrics.kwh) ?? asNumber(eco.kwh) ?? 0;
  const literValue = asNumber(metrics.liters) ?? asNumber(eco.liters) ?? 0;
  const co2Value = asNumber(metrics.co2e_tonnes) ?? 0;
  const beds = asNumber(metrics.beds_unlocked) ?? asNumber(simulation.beds_freed);
  const weeks = asNumber(metrics.weeks_cut) ?? asNumber(simulation.weeks_cut);
  const qty = asNumber(payload.qty);
  const sku = typeof payload.sku === "string" ? payload.sku.replace(/_/g, " ") : null;

  const role = ticket.required_role || ticketRole(ticket.workflow_id);
  const copy = plainCopy({
    workflow: ticket.workflow_id || "",
    from,
    to,
    money,
    qty,
    sku,
    beds,
    weeks,
  });

  const tone: Strain = ticket.workflow_id === "watchdog" ? "critical" : "watch";
  const route =
    copy.showRoute && (from || to)
      ? [from, to].filter(Boolean).join(" → ")
      : undefined;
  const codeRoute = [fromCode, toCode].filter(Boolean).join(" → ");
  const detail = codeRoute && codeRoute !== route ? codeRoute : undefined;

  return {
    id: ticket.ticket_id,
    type: ticket.kind || ticketType(ticket.workflow_id),
    headline: copy.headline,
    ask: copy.ask,
    route,
    detail,
    needsRole: `Needs ${ROLE_SHORT_LABELS[role]}`,
    tone,
    from,
    to,
    why: summary,
    savings: {
      money: money ?? 0,
      kwh: kwhValue,
      liters: literValue,
      co2: co2Value,
    },
  };
}

export function pending(ticket: FacilityTicket) {
  const stage = ticket.ui_stage || ticket.status;
  return stage === "awaiting_approval" || stage === "triggered" || ticket.status === "pending_approval";
}
