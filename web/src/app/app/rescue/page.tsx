"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { DecisionCard, type DecisionModel } from "@/components/brand/DecisionCard";
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader } from "@/components/brand/PageStates";
import { api } from "@/lib/api";
import { useAssumptions } from "@/lib/assumptions-context";
import { pending, ticketDecision } from "@/lib/decisions";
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

  const live = tickets.filter(
    (ticket) =>
      pending(ticket) &&
      (ticket.workflow_id === "supply_swap" || ticket.workflow_id === "po_blocker") &&
      !hidden.includes(ticket.ticket_id),
  );

  const cards = board ? buildCards(board, site.systemCode, assumptions.kit_value) : [];
  const visible = cards.filter((card) => !hidden.includes(card.id));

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
        lede="Near-expiry stock moves to the short ward. Duplicate purchase orders stop."
      />
      <p className="mb-6 text-xs text-muted">
        L1 finds the busy ward from burnout and elective waits. L2 surplus/shortfall uses NHSBSA
        Secondary Care Medicines Data (SCMD) IV throughput — England-native, peer-calibrated
        elsewhere. Electricity and water stay at zero unless a bed-day is freed.
      </p>
      {board?.match?.stock_note ? (
        <p className="mb-6 text-xs text-muted">
          <span className="font-medium text-slate-600">L2</span> {board.match.stock_note}
          {board.match.stock_period ? ` · ${board.match.stock_period}` : ""}
        </p>
      ) : null}
      {loading ? <LoadingBlock label="Loading the pharmacy board…" /> : null}
      {!loading && error ? <ErrorBlock message={error} onRetry={() => void load()} /> : null}
      {!loading && !error && visible.length === 0 && live.length === 0 ? (
        <EmptyBlock title="No medicine to rescue in this country." />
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
        <ul className="mt-8 space-y-2 text-sm text-muted">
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
      ? `Move ${move.toLocaleString("en-GB")} ${unit} from the surplus shelf to cover ${shortfall.toLocaleString("en-GB")} short at the busy site before stock is incinerated.`
      : "Kits are sitting unused while another ward is short. Move them across before they expire.";
  const rescue: DecisionModel = {
    id: "rescue",
    type: "Medicine rescue",
    headline: "Rescue expiring medicine",
    ask: rescueAsk,
    needsRole: "Needs Pharmacist",
    tone: "watch",
    from,
    to,
    route: `${from} → ${to}`,
    fromCaption:
      l2 && surplus
        ? `${surplus.toLocaleString("en-GB")} ${unit} near expiry`
        : "expiry under 60 days",
    toCaption:
      l2 && shortfall
        ? `${shortfall.toLocaleString("en-GB")} ${unit} below buffer`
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
    "Another hospital already holds these kits. Approve to stop the duplicate purchase and use that shelf instead.";
  const po: DecisionModel = {
    id: "po",
    type: "Block PO",
    headline: "Stop a duplicate order",
    ask: poAsk,
    needsRole: "Needs Pharmacist",
    tone: "watch",
    from: "New order · 500 surgical kits",
    to: from,
    route: `New order → ${from}`,
    toCaption: "neighbour surplus",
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
