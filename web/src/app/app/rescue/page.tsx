"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { DecisionCard, type DecisionModel } from "@/components/brand/DecisionCard";
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader } from "@/components/brand/PageStates";
import { api } from "@/lib/api";
import { useAssumptions } from "@/lib/assumptions-context";
import { decisionDedupeKey, dedupePendingTickets, pending, ticketDecision } from "@/lib/decisions";
import { useRole } from "@/lib/role-context";
import { useSite } from "@/lib/site-context";
import type { FacilityTicket } from "@/lib/types";

type Pool = {
  id: string;
  name: string;
  status: string;
  risk: string;
  units_at_risk: number;
  est_gbp_value: number;
  driver: string;
};

type Board = {
  country_name: string;
  clinical_pools: Pool[];
  match: {
    donor: string | null;
    donor_name: string | null;
    receiver: string | null;
    receiver_name: string | null;
    stock_layer?: string | null;
    donor_surplus_units?: number | null;
    receiver_shortfall_units?: number | null;
    move_units?: number | null;
    stock_unit?: string | null;
    stock_source?: string | null;
    stock_note?: string | null;
    stock_medicine_class?: string | null;
    stock_period?: string | null;
  };
  est_gbp_recovery: number;
  est_co2e_saved_t: number;
  pools: { system_code: string; name: string; status: string; risk: string }[];
};

export default function RescuePage() {
  const { site } = useSite();
  const { assumptions } = useAssumptions();
  const { requireRole } = useRole();
  const [board, setBoard] = useState<Board | null>(null);
  const [tickets, setTickets] = useState<FacilityTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [fhir, setFhir] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [supply, rows] = await Promise.all([
        api.supply(site.iso3),
        api.tickets({ iso3: site.iso3 }).catch(() => [] as FacilityTicket[]),
      ]);
      setBoard(supply as unknown as Board);
      setTickets(rows);
      setError(null);
    } catch {
      setError("Medicine rescue did not load.");
    } finally {
      setLoading(false);
    }
  }, [site.iso3]);

  useEffect(() => {
    void load();
  }, [load]);

  const live = useMemo(
    () =>
      dedupePendingTickets(
        tickets.filter(
          (ticket) =>
            pending(ticket) &&
            (ticket.workflow_id === "supply_swap" || ticket.workflow_id === "po_blocker") &&
            !hidden.includes(ticket.ticket_id),
        ),
      ),
    [hidden, tickets],
  );
  const liveKeys = useMemo(
    () => new Set(live.map((ticket) => decisionDedupeKey(ticket))),
    [live],
  );

  const cards = board ? buildCards(board, site.systemCode, assumptions.kit_value) : [];
  const visible = cards.filter((card) => {
    if (hidden.includes(card.id)) return false;
    const donor = board?.match.donor || "";
    const receiver = board?.match.receiver || "";
    if (!donor || !receiver) return true;
    const workflow = card.id === "po" ? "po_blocker" : "supply_swap";
    return !liveKeys.has(`${workflow}|${donor}|${receiver}|${site.iso3 || ""}`);
  });

  async function approveRescue() {
    if (!board) return;
    if (!requireRole("pharmacist", "Approve rescue")) return;
    setBusy("rescue");
    try {
      const qty = board.match.move_units || 120;
      const sku = board.match.stock_layer === "L2" ? "iv_antibiotic_vial" : "surgical_kit";
      const result = (await api.approveSwap({
        iso3: site.iso3,
        donor: board.match.donor,
        receiver: board.match.receiver,
        sku,
        qty,
        role: "pharmacist",
      })) as { ticket_id?: string; fhir_preview?: unknown };
      if (result.fhir_preview) setFhir(JSON.stringify(result.fhir_preview, null, 2));
      setHidden((current) => [...current, "rescue"]);
      toast("Rescue approved", {
        description: `${board.match.donor_name ?? board.match.donor} → ${board.match.receiver_name ?? board.match.receiver}`,
      });
      await load();
    } catch {
      setError("The rescue did not save. Retry.");
    } finally {
      setBusy(null);
    }
  }

  async function approvePo() {
    if (!board?.match.donor) return;
    const region = board.match.receiver || board.match.donor;
    if (!requireRole("pharmacist", "Approve PO block")) return;
    setBusy("po");
    try {
      const decision = (await api.poTest({
        region,
        sku: "surgical_kit",
        qty: 500,
        role: "pharmacist",
        iso3: site.iso3,
        assumptions,
        dispatch_n8n: true,
      })) as { ticket_id?: string; blocked?: boolean; gbp_protected?: number };
      if (decision.ticket_id) {
        await api.webhook({
          ticket_id: decision.ticket_id,
          approved: true,
          role: "pharmacist",
          actor: "command-center",
          channel: "ui",
          required_role: "pharmacist",
        });
      }
      setHidden((current) => [...current, "po"]);
      toast(decision.blocked ? "Purchase order blocked" : "Order allowed", {
        description: decision.blocked
          ? `Neighbour stock replaces 500 kits.`
          : "No sister surplus covered this order.",
      });
      await load();
    } catch {
      setError("The purchase-order check did not save. Retry.");
    } finally {
      setBusy(null);
    }
  }

  async function approveTicket(ticket: FacilityTicket) {
    const needed = ticket.required_role || "pharmacist";
    if (!requireRole(needed, "Approve rescue")) return;
    setBusy(ticket.ticket_id);
    try {
      await api.webhook({
        ticket_id: ticket.ticket_id,
        approved: true,
        role: needed,
        actor: "command-center",
        channel: "ui",
        required_role: needed,
      });
      toast("Approved", { description: ticket.summary });
      await load();
    } catch {
      setError("That decision did not save. Retry.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Medicine rescue"
        lede="Medicine about to expire can still help patients. We find the shelf with too much, and the ward that is short, then ask you to move it across."
      />
      <p className="mb-6 text-base leading-relaxed text-muted">
        If another hospital already holds the same kits, we also ask you to stop a new purchase
        before money is spent twice.
      </p>
      {board?.match?.stock_note ? (
        <p className="mb-6 text-base leading-relaxed text-muted">
          {board.match.stock_note}
          {board.match.stock_period ? ` (${board.match.stock_period})` : ""}
        </p>
      ) : null}
      {loading ? <LoadingBlock label="Loading medicine rescues…" /> : null}
      {!loading && error ? <ErrorBlock message={error} onRetry={() => void load()} /> : null}
      {!loading && !error && visible.length === 0 && live.length === 0 ? (
        <EmptyBlock
          title="No medicine to rescue here"
          lede="Try another country on Radar, or check back when a ward is short."
        />
      ) : null}
      <div className="space-y-4">
        {live.map((ticket) => (
          <DecisionCard
            key={ticket.ticket_id}
            decision={ticketDecision(ticket)}
            busy={busy === ticket.ticket_id}
            approveLabel={ticket.workflow_id === "po_blocker" ? "Approve PO block" : "Approve rescue"}
            onApprove={() => void approveTicket(ticket)}
          />
        ))}
        {visible.map((card, index) => (
          <DecisionCard
            key={card.id}
            decision={card}
            primary={index === 0 && live.length === 0}
            busy={busy === card.id}
            approveLabel={card.id === "po" ? "Approve PO block" : "Approve rescue"}
            onApprove={() => void (card.id === "po" ? approvePo() : approveRescue())}
          />
        ))}
      </div>
      {board?.clinical_pools?.length ? (
        <ul className="mt-8 space-y-2 text-base text-muted">
          {board.clinical_pools.map((pool) => (
            <li key={pool.id}>
              {pool.name} · {pool.status} · {pool.risk} · {pool.units_at_risk.toLocaleString("en-GB")} units. {pool.driver}
            </li>
          ))}
        </ul>
      ) : null}
      {fhir ? (
        <pre className="mt-6 overflow-x-auto rounded-lg border border-hairline bg-paper p-4 text-xs text-muted">
          {fhir}
        </pre>
      ) : null}
    </div>
  );
}

function buildCards(board: Board, systemCode: string | null, kitValue: number): DecisionModel[] {
  if (systemCode && board.match.donor !== systemCode && board.match.receiver !== systemCode) {
    const named = board.pools.find((pool) => pool.system_code === systemCode);
    if (!named) return [];
  }
  const from = board.match.donor_name || board.match.donor || "Surplus shelf";
  const to = board.match.receiver_name || board.match.receiver || "Busy ward";
  const unit = (board.match.stock_unit || "units").toLowerCase();
  const surplus = board.match.donor_surplus_units;
  const shortfall = board.match.receiver_shortfall_units;
  const move = board.match.move_units;
  const l2 = board.match.stock_layer === "L2";
  const rescueAsk =
    l2 && move && shortfall
      ? `Send ${move.toLocaleString("en-GB")} ${unit} from the hospital with spare stock to cover ${shortfall.toLocaleString("en-GB")} needed at the busy site, before the medicine is thrown away.`
      : "One hospital has kits sitting unused. Another is short. Move them across before they expire.";
  const rescue: DecisionModel = {
    id: "rescue",
    type: "Medicine rescue",
    headline: "Move medicine before it expires",
    ask: rescueAsk,
    needsRole: "Needs a pharmacist",
    tone: "watch",
    from,
    to,
    route: `${from} → ${to}`,
    fromCaption:
      l2 && surplus
        ? `${surplus.toLocaleString("en-GB")} ${unit} close to expiry`
        : "expires within 60 days",
    toCaption:
      l2 && shortfall
        ? `${shortfall.toLocaleString("en-GB")} ${unit} short`
        : "busy ward",
    why: rescueAsk,
    savings: {
      money: board.est_gbp_recovery,
      kwh: 0,
      liters: 0,
      co2: board.est_co2e_saved_t,
    },
  };
  const poAsk =
    "Another hospital already has these kits on the shelf. Say yes to cancel the new order and use what is already there.";
  const po: DecisionModel = {
    id: "po",
    type: "Block PO",
    headline: "Stop buying what you already have",
    ask: poAsk,
    needsRole: "Needs a pharmacist",
    tone: "watch",
    from: "New order · 500 surgical kits",
    to: from,
    route: `New order → ${from}`,
    toCaption: "spare stock nearby",
    why: poAsk,
    savings: {
      money: Math.round(500 * kitValue * 0.9),
      kwh: 0,
      liters: 0,
      co2: Math.round(((500 * 0.85 * 2.8) / 1000) * 100) / 100,
    },
  };
  return [rescue, po];
}
