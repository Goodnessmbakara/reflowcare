import type { DecisionModel } from "@/components/brand/DecisionCard";
import type { Savings } from "@/components/brand/SavingsLine";
import type { FacilityTicket, Role } from "@/lib/types";
import { ROLE_SHORT_LABELS } from "@/lib/types";
import { gbp } from "@/lib/format";
import type { Strain } from "@/lib/models";
import { snapshotSystemByCode } from "@/lib/snapshot-data";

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

const SKU_LABELS: Record<string, string> = {
  surgical_kit: "Surgical Kits",
  surgical_kits: "Surgical Kits",
  iv_antibiotics: "IV Antibiotics",
  ppe: "PPE",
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

/** Title-case SKU codes: surgical_kit → Surgical Kits. */
export function formatSku(raw?: string | null): string | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (SKU_LABELS[key]) return SKU_LABELS[key];
  const words = raw
    .trim()
    .replace(/[_-]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
  return words.length ? words.join(" ") : null;
}

/** Map GBR-R02 → "South East Trust"; leave already-human names alone. */
export function humanPlace(raw?: string | null): string {
  const value = (raw || "").trim();
  if (!value) return "";
  if (/sister hospital|nursing lead/i.test(value)) return value;
  const codeMatch = value.match(/^[A-Z]{3}-R\d+$/i);
  const code = codeMatch ? value.toUpperCase() : placeCode(value);
  if (code) {
    const system = snapshotSystemByCode(code);
    if (system?.zone_name) return `${system.zone_name} Trust`;
    if (system?.label) {
      const short = system.label.replace(/^[A-Za-z ]+\s+/, "").replace(/\s*·\s*R\d+$/i, "").trim();
      return short ? `${short} Trust` : system.label;
    }
    return `Region ${Number(code.split("-R")[1])}`;
  }
  // Strip trailing codes from "Midlands Trust (GBR-R05)" style strings
  const stripped = value.replace(/\s*\([A-Z]{3}-R\d+\)\s*$/i, "").trim();
  return stripped || value;
}

function placeCode(raw?: string | null): string | undefined {
  const value = (raw || "").trim();
  const embedded = value.match(/\b([A-Z]{3}-R\d+)\b/i);
  if (embedded) return embedded[1].toUpperCase();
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

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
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
  burnout: number | null;
}): { headline: string; ask: string; showRoute: boolean } {
  const moneyLabel = input.money != null && input.money > 0 ? gbp(input.money) : null;
  const qtyLabel =
    input.qty != null && input.qty > 0
      ? `${input.qty.toLocaleString("en-GB")} ${input.sku || "items"}`
      : null;

  switch (input.workflow) {
    case "po_blocker":
      return {
        headline: "Stop buying what you already have",
        ask: qtyLabel
          ? `Cancel this order for ${qtyLabel} at ${input.to || "the busy hospital"}. ${input.from || "Another hospital nearby"} already has spare stock${moneyLabel ? `, which keeps about ${moneyLabel}` : ""}.`
          : `Another hospital already has these kits. Say yes to cancel the purchase${moneyLabel ? ` and keep about ${moneyLabel}` : ""}.`,
        showRoute: true,
      };
    case "paired_swap": {
      const bedsBit =
        input.beds != null && input.beds > 0
          ? ` and free about ${input.beds.toLocaleString("en-GB")} beds`
          : "";
      const waitBit =
        input.weeks != null && input.weeks > 0
          ? `shorten waits by about ${input.weeks.toFixed(1)} weeks`
          : "shorten the waiting list";
      return {
        headline: "Move patients to a quieter hospital",
        ask: `Send planned patients from ${input.from || "the busy hospital"} to ${input.to || "a quieter sister hospital"} to ${waitBit}${bedsBit}${moneyLabel ? `. That keeps about ${moneyLabel}` : ""}.`,
        showRoute: true,
      };
    }
    case "supply_swap":
      return {
        headline: "Move medicine before it expires",
        ask: `Send stock that is close to expiry from ${input.from || "a hospital with spare shelves"} to ${input.to || "a busy ward"} before it is thrown away${moneyLabel ? `. That keeps about ${moneyLabel}` : ""}.`,
        showRoute: true,
      };
    case "watchdog":
      return {
        headline: "Staff are under strain",
        ask:
          input.burnout != null
            ? `${input.from || "This hospital"} scores ${input.burnout}/100 on staff strain. Alert the nursing lead so help can arrive before the next six months get worse.`
            : "Alert the nursing lead about rising staff strain, so they can act before the next six months get harder.",
        showRoute: false,
      };
    case "cfo_receipt":
      return {
        headline: "Issue a savings receipt",
        ask: `Publish a simple receipt for the money and carbon saved${moneyLabel ? ` — about ${moneyLabel}` : ""}.`,
        showRoute: false,
      };
    default:
      return {
        headline: ticketType(input.workflow),
        ask: "Say yes to this hospital ask, or decline it.",
        showRoute: Boolean(input.from || input.to),
      };
  }
}

function fhirPair(payload: Record<string, unknown>, decision: Record<string, unknown>) {
  const fhir = asRecord(payload.fhir_preview).resourceType
    ? asRecord(payload.fhir_preview)
    : asRecord(decision.fhir_preview);
  const from = asRecord(fhir.deliverFrom);
  const to = asRecord(fhir.deliverTo);
  return {
    donor: asString(from.display),
    receiver: asString(to.display),
  };
}

function summaryPair(summary: string): { donor: string | null; receiver: string | null } {
  const fromTo = summary.match(/from\s+([A-Z]{3}-R\d+)\s+to\s+([A-Z]{3}-R\d+)/i);
  if (fromTo) return { donor: fromTo[1].toUpperCase(), receiver: fromTo[2].toUpperCase() };
  const arrow = summary.match(/([A-Z]{3}-R\d+)\s*→\s*([A-Z]{3}-R\d+)/i);
  if (arrow) return { donor: arrow[1].toUpperCase(), receiver: arrow[2].toUpperCase() };
  const topRisk = summary.match(/Top risk:\s*([A-Z]{3}-R\d+)/i);
  if (topRisk) return { donor: topRisk[1].toUpperCase(), receiver: null };
  const top = summary.match(/\btop\s+([A-Z]{3}-R\d+)\b/i);
  if (top) return { donor: top[1].toUpperCase(), receiver: null };
  const single = summary.match(/\b([A-Z]{3}-R\d+)\b/i);
  return { donor: single ? single[1].toUpperCase() : null, receiver: null };
}

function ticketPair(ticket: FacilityTicket): { donor: string; receiver: string } {
  const payload = asRecord(ticket.payload);
  const decision = asRecord(payload.decision);
  const fhir = fhirPair(payload, decision);
  const fromSummary = summaryPair(ticket.summary || "");
  let donor =
    asString(payload.donor) ||
    asString(decision.donor) ||
    fhir.donor ||
    asString(payload.system_code) ||
    asString(payload.surplus_region) ||
    asString(decision.surplus_region) ||
    fromSummary.donor ||
    "";
  let receiver =
    asString(payload.receiver) ||
    asString(decision.receiver) ||
    fhir.receiver ||
    fromSummary.receiver ||
    "";
  // Prefer FHIR / distinct sister when payload wrongly pairs a hospital with itself.
  if (donor && receiver && donor === receiver && fhir.receiver && fhir.receiver !== donor) {
    receiver = fhir.receiver;
  }
  if (donor && receiver && donor === receiver && fhir.donor && fhir.donor !== receiver) {
    donor = fhir.donor;
  }
  // Last resort: region on PO decision is the ordering site (receiver), not the donor.
  if (!receiver) {
    receiver =
      asString(payload.region) ||
      asString(decision.region) ||
      "";
    if (receiver && donor && receiver === donor) receiver = "";
  }
  return { donor, receiver };
}

/** Stable key for collapsing duplicate pending cards. */
export function decisionDedupeKey(ticket: FacilityTicket): string {
  const { donor, receiver } = ticketPair(ticket);
  return `${ticket.workflow_id || "unknown"}|${donor}|${receiver}|${ticket.iso3 || ""}`;
}

/** Keep the newest card per type + donor + receiver. */
export function dedupePendingTickets(tickets: FacilityTicket[]): FacilityTicket[] {
  const byKey = new Map<string, FacilityTicket>();
  for (const ticket of tickets) {
    const key = decisionDedupeKey(ticket);
    const prior = byKey.get(key);
    if (!prior) {
      byKey.set(key, ticket);
      continue;
    }
    const priorTs = Date.parse(String(prior.created_at || 0)) || 0;
    const nextTs = Date.parse(String(ticket.created_at || 0)) || 0;
    if (nextTs >= priorTs) byKey.set(key, ticket);
  }
  return [...byKey.values()];
}

export function ticketDecision(ticket: FacilityTicket): DecisionModel {
  const summary = ticket.summary || ticket.ticket_id;
  const payload = asRecord(ticket.payload);
  const decision = asRecord(payload.decision);
  const metrics = asRecord(payload.metrics);
  const simulation = asRecord(payload.simulation);
  const eco = asRecord(simulation.eco);
  const scan = asRecord(payload.scan);
  const topAlert = Array.isArray(scan.alerts) ? asRecord(scan.alerts[0]) : {};

  const pair = ticketPair(ticket);
  const donorRaw =
    asString(payload.donor_name) ||
    asString(decision.donor_name) ||
    pair.donor ||
    "";
  const receiverRaw =
    asString(payload.receiver_name) ||
    asString(decision.receiver_name) ||
    pair.receiver ||
    "";
  const code = asString(payload.system_code) || pair.donor || undefined;

  const fromSource = donorRaw || code || "";
  let toSource =
    receiverRaw ||
    (ticket.workflow_id === "watchdog" ? "Nursing lead" : "Sister hospital");

  // Never show a hospital transferring to itself on the card.
  if (
    fromSource &&
    toSource &&
    placeCode(fromSource) &&
    placeCode(fromSource) === placeCode(toSource)
  ) {
    toSource = "Sister hospital";
  }

  const from = humanPlace(fromSource) || ticket.iso3;
  const to = humanPlace(toSource) || "Sister hospital";
  const fromCode = placeCode(fromSource);
  const toCode = placeCode(toSource);

  const money =
    asNumber(metrics.gbp_rescued) ??
    asNumber(payload.gbp_protected) ??
    asNumber(decision.gbp_protected) ??
    moneyFrom(summary);

  const kwhValue = asNumber(metrics.kwh) ?? asNumber(eco.kwh) ?? 0;
  const literValue = asNumber(metrics.liters) ?? asNumber(eco.liters) ?? 0;
  const co2Value =
    asNumber(metrics.co2e_tonnes) ??
    asNumber(payload.co2e_tonnes) ??
    asNumber(decision.co2e_tonnes) ??
    0;
  const beds = asNumber(metrics.beds_unlocked) ?? asNumber(simulation.beds_freed);
  const weeks = asNumber(metrics.weeks_cut) ?? asNumber(simulation.weeks_cut);
  const qty = asNumber(payload.qty) ?? asNumber(decision.qty);
  const sku =
    formatSku(asString(payload.sku_label)) ||
    formatSku(asString(decision.sku_label)) ||
    formatSku(asString(payload.sku)) ||
    formatSku(asString(decision.sku));

  const burnout =
    asNumber(payload.burnout_index) ??
    asNumber(topAlert.burnout_index) ??
    null;
  const projectedBurnout =
    asNumber(payload.projected_burnout_2q) ??
    asNumber(topAlert.projected_burnout_2q) ??
    null;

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
    burnout,
  });

  const tone: Strain = ticket.workflow_id === "watchdog" ? "critical" : "watch";
  const route =
    copy.showRoute && from && to && from !== to
      ? [from, to].filter(Boolean).join(" → ")
      : undefined;
  const codeRoute =
    fromCode && toCode && fromCode !== toCode ? `${fromCode} → ${toCode}` : undefined;
  const detail = codeRoute && codeRoute !== route ? codeRoute : undefined;

  const savings: Savings = {
    money: money && money > 0 ? money : 0,
    kwh: kwhValue > 0 ? kwhValue : 0,
    liters: literValue > 0 ? literValue : 0,
    co2: co2Value > 0 ? co2Value : 0,
  };

  if (ticket.workflow_id === "watchdog") {
    const highlights: NonNullable<Savings["highlights"]> = [];
    if (burnout != null) {
      highlights.push({
        key: "burnout",
        label: `Burnout ${burnout}/100`,
        title: "Current staff burnout score",
        emphasis: true,
      });
    }
    highlights.push({
      key: "er",
      label:
        projectedBurnout != null
          ? `6-month ER crash risk · ${projectedBurnout}/100`
          : "6-month ER crash risk",
      title: "Projected emergency strain if no action",
    });
    savings.highlights = highlights;
    // Hide empty money/eco zeroes on burnout cards
    savings.money = 0;
    savings.kwh = 0;
    savings.liters = 0;
    savings.co2 = 0;
  } else if (ticket.workflow_id === "po_blocker") {
    // Prefer cash + avoided incineration; drop empty kWh/water rows
    savings.kwh = 0;
    savings.liters = 0;
  }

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
    savings,
  };
}

export function pending(ticket: FacilityTicket) {
  const stage = ticket.ui_stage || ticket.status;
  return stage === "awaiting_approval" || stage === "triggered" || ticket.status === "pending_approval";
}
