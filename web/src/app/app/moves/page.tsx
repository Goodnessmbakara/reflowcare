"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { DecisionCard, type DecisionModel } from "@/components/brand/DecisionCard";
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader } from "@/components/brand/PageStates";
import { api } from "@/lib/api";
import { co2FromEco } from "@/lib/format";
import { pending, ticketDecision } from "@/lib/decisions";
import { strainOf, type Strain } from "@/lib/models";
import { useAssumptions } from "@/lib/assumptions-context";
import { useRole } from "@/lib/role-context";
import { useSite } from "@/lib/site-context";
import type { FacilityTicket } from "@/lib/types";

type Spread = {
  system_code: string;
  name: string;
  before_wait: number;
  after_wait: number;
  before_burnout: number | null;
};

type Sim = {
  beds_freed: number;
  gbp_saved: number;
  weeks_cut: number;
  eco: { kwh: number; liters: number; waste_kg: number };
  regional_spread: Spread[];
};

export default function MovesPage() {
  const { site } = useSite();
  const { assumptions } = useAssumptions();
  const { role, requireRole } = useRole();
  const [rebalance, setRebalance] = useState(25);
  const [los, setLos] = useState(5.5);
  const [vacancy, setVacancy] = useState(2);
  const [urgency, setUrgency] = useState<"all" | Strain>("all");
  const [sim, setSim] = useState<Sim | null>(null);
  const [tickets, setTickets] = useState<FacilityTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [simulation, rows] = await Promise.all([
        api.simulate({
          iso3: site.iso3,
          rebalance_pct: rebalance,
          los_target_days: los,
          vacancy_reduction_pct: vacancy,
          assumptions,
          role,
          commit: false,
        }),
        api.tickets({ iso3: site.iso3 }).catch(() => [] as FacilityTicket[]),
      ]);
      setSim(simulation as unknown as Sim);
      setTickets(rows);
      setError(null);
    } catch {
      setError("Patient moves did not load.");
    } finally {
      setLoading(false);
    }
  }, [assumptions, los, rebalance, role, site.iso3, vacancy]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  const cards = useMemo(() => buildCards(sim, site.systemCode, assumptions.kwh_per_bed_day), [assumptions.kwh_per_bed_day, sim, site.systemCode]);
  const live = tickets.filter(
    (ticket) =>
      pending(ticket) &&
      ticket.workflow_id === "paired_swap" &&
      !done.includes(ticket.ticket_id),
  );
  const visible = cards.filter((card) => urgency === "all" || card.tone === urgency);

  async function approvePlan(card: DecisionModel) {
    if (!requireRole("ward_ops", "Approve move")) {
      try {
        await api.simulate({
          iso3: site.iso3,
          rebalance_pct: rebalance,
          los_target_days: los,
          vacancy_reduction_pct: vacancy,
          assumptions,
          role,
          commit: true,
        });
      } catch {
        /* refusal is audited */
      }
      return;
    }
    setBusy(card.id);
    try {
      const raised = (await api.n8nPairedSwap({
        iso3: site.iso3,
        rebalance_pct: rebalance,
        los_target_days: los,
        vacancy_reduction_pct: vacancy,
        assumptions,
        role,
        dispatch_n8n: true,
      })) as { ticket_id?: string };
      if (raised.ticket_id) {
        await api.webhook({
          ticket_id: raised.ticket_id,
          approved: true,
          role,
          actor: "command-center",
          channel: "ui",
          required_role: "ward_ops",
        });
      }
      setDone((current) => [...current, card.id]);
      toast("Move approved", {
        description: `${card.from} → ${card.to}. The alert is on the activity ledger.`,
      });
      await load();
    } catch {
      setError("The move did not save. Retry.");
    } finally {
      setBusy(null);
    }
  }

  async function approveTicket(ticket: FacilityTicket) {
    if (!requireRole(ticket.required_role, "Approve move")) return;
    setBusy(ticket.ticket_id);
    try {
      await api.webhook({
        ticket_id: ticket.ticket_id,
        approved: true,
        role,
        actor: "command-center",
        channel: "ui",
        required_role: ticket.required_role,
      });
      setDone((current) => [...current, ticket.ticket_id]);
      toast("Move approved", { description: ticket.summary });
      await load();
    } catch {
      setError("The move did not save. Retry.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Patient moves"
        lede="From the hospital at the wait cliff to the sister site with beds."
      />
      <div className="mb-8 grid gap-6 md:grid-cols-3">
        <Slider label="Backlog to move" value={rebalance} min={0} max={40} step={1} suffix="%" onChange={setRebalance} />
        <Slider label="Length of stay target" value={los} min={4} max={12} step={0.1} suffix=" days" onChange={setLos} />
        <Slider label="Vacancy reduction" value={vacancy} min={0} max={5} step={0.5} suffix=" pts" onChange={setVacancy} />
      </div>
      <label className="mb-8 block max-w-xs">
        <span className="text-xs font-semibold text-muted">Urgency</span>
        <select className="field mt-2" value={urgency} onChange={(event) => setUrgency(event.target.value as "all" | Strain)}>
          <option value="all">All</option>
          <option value="critical">Critical</option>
          <option value="watch">Watch</option>
          <option value="clear">Clear</option>
        </select>
      </label>
      <p className="mb-6 text-xs text-muted">
        L1 waits and burnout. L2 £ per bed-day, kWh, litres, and CO₂ factors. Change unit costs from the session menu.
      </p>

      {loading ? <LoadingBlock label="Loading moves…" /> : null}
      {!loading && error ? <ErrorBlock message={error} onRetry={() => void load()} /> : null}
      {!loading && !error && visible.length === 0 && live.length === 0 ? (
        <EmptyBlock title="No patient moves for this hospital." lede="Pick another country on the strain radar." />
      ) : null}

      <div className="space-y-4">
        {live.map((ticket, index) => (
          <DecisionCard
            key={ticket.ticket_id}
            decision={ticketDecision(ticket)}
            primary={index === 0 && visible.length === 0}
            busy={busy === ticket.ticket_id}
            approveLabel="Approve move"
            onApprove={() => void approveTicket(ticket)}
          />
        ))}
        {visible
          .filter((card) => !done.includes(card.id))
          .map((card, index) => (
            <DecisionCard
              key={card.id}
              decision={card}
              primary={index === 0}
              busy={busy === card.id}
              approveLabel="Approve move"
              onApprove={() => void approvePlan(card)}
            />
          ))}
      </div>
    </div>
  );
}

function buildCards(sim: Sim | null, systemCode: string | null, kwhPerBedDay: number): DecisionModel[] {
  if (!sim?.regional_spread?.length) return [];
  const spread = [...sim.regional_spread].sort((a, b) => b.before_wait - a.before_wait);
  const donors = spread.slice(0, 3);
  const receivers = [...spread].reverse();
  const gaps = donors.map((donor) => Math.max(0.4, donor.before_wait - receivers[0].before_wait));
  const total = gaps.reduce((sum, gap) => sum + gap, 0) || 1;
  return donors
    .filter((donor) => !systemCode || donor.system_code === systemCode || receivers.some((row) => row.system_code === systemCode))
    .map((donor, index) => {
      const receiver = receivers[index] && receivers[index].system_code !== donor.system_code ? receivers[index] : receivers[0];
      const share = gaps[index] / total;
      const tone = strainOf({
        burnout_index: donor.before_burnout,
        vacancy_rate_pct: null,
        elective_wait_weeks: donor.before_wait,
      });
      const kwh = Math.round(sim.eco.kwh * share);
      const liters = Math.round(sim.eco.liters * share);
      const waste = sim.eco.waste_kg * share;
      return {
        id: `${donor.system_code}-${receiver.system_code}`,
        type: "Patient move",
        tone,
        from: donor.name,
        to: receiver.name,
        fromCaption: `${donor.before_wait} week wait`,
        toCaption: `${receiver.before_wait} week wait`,
        why: `Wait cliff and burnout ${donor.before_burnout ?? "—"}. Moving this share frees ${Math.max(1, Math.round(sim.beds_freed * share))} beds and cuts about ${sim.weeks_cut} weeks off the national wait.`,
        savings: {
          money: Math.round(sim.gbp_saved * share),
          kwh,
          liters,
          co2: co2FromEco(kwh, waste, kwhPerBedDay),
        },
      };
    });
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-xs font-semibold text-muted">
        {label}
        <span className="num text-sm text-ink">
          {value}
          {suffix}
        </span>
      </span>
      <input
        type="range"
        className="mt-4 h-2 w-full accent-reflow-teal"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
