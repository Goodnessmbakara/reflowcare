"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { DecisionCard, type DecisionModel } from "@/components/brand/DecisionCard";
import { METRIC_TITLES } from "@/components/brand/MetricExplainer";
import { StatusChip } from "@/components/brand/StatusChip";
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader } from "@/components/brand/PageStates";
import { SourceBadge } from "@/components/SourceBadge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { gbp, weeks } from "@/lib/format";
import { decisionDedupeKey, dedupePendingTickets, pending, ticketDecision } from "@/lib/decisions";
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
  wait_layer?: "L1" | "L2" | string;
  wait_source?: string | null;
  wait_metric?: string | null;
};

type Sim = {
  beds_freed: number;
  gbp_saved: number;
  weeks_cut: number;
  eco: { kwh: number; liters: number; waste_kg: number };
  regional_spread: Spread[];
};

type MovePlan = DecisionModel & {
  beds: number;
  weeksCut: number;
  fromWait: number;
  toWait: number;
  fromCode: string;
  toCode: string;
  waitLayer: "L1" | "L2";
  mixedClocks: boolean;
};

export default function MovesPage() {
  const { site } = useSite();
  const { assumptions } = useAssumptions();
  const { requireRole } = useRole();
  const [rebalance, setRebalance] = useState(25);
  const [los, setLos] = useState(5.5);
  const [vacancy, setVacancy] = useState(2);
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
          role: "ward_ops",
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
  }, [assumptions, los, rebalance, site.iso3, vacancy]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  const live = useMemo(
    () =>
      dedupePendingTickets(
        tickets.filter(
          (ticket) =>
            pending(ticket) &&
            ticket.workflow_id === "paired_swap" &&
            !done.includes(ticket.ticket_id),
        ),
      ),
    [done, tickets],
  );
  const liveKeys = useMemo(
    () => new Set(live.map((ticket) => decisionDedupeKey(ticket))),
    [live],
  );
  const cards = useMemo(
    () => buildCards(sim, site.systemCode),
    [sim, site.systemCode],
  );
  const openCards = cards.filter((card) => {
    if (done.includes(card.id)) return false;
    // Don't stack a sim plan on top of an identical pending ticket.
    const key = `paired_swap|${card.fromCode}|${card.toCode}|${site.iso3 || ""}`;
    return !liveKeys.has(key);
  });
  const [hero, ...alternates] = openCards;

  async function approvePlan(card: MovePlan) {
    if (!requireRole("ward_ops", "Approve move")) return;
    setBusy(card.id);
    try {
      const raised = (await api.n8nPairedSwap({
        iso3: site.iso3,
        rebalance_pct: rebalance,
        los_target_days: los,
        vacancy_reduction_pct: vacancy,
        assumptions,
        role: "ward_ops",
        dispatch_n8n: true,
        donor: card.fromCode,
        receiver: card.toCode,
      })) as { ticket_id?: string };
      if (raised.ticket_id) {
        await api.webhook({
          ticket_id: raised.ticket_id,
          approved: true,
          role: "ward_ops",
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
    const needed = ticket.required_role || "ward_ops";
    if (!requireRole(needed, "Approve move")) return;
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
        lede="Some hospitals have long queues for planned care. Others have room. This page shows how to send patients to the quieter place, so people wait less."
      />

      <details className="mb-8 rounded-lg border border-hairline bg-paper">
        <summary className="cursor-pointer list-none px-4 py-3 text-base font-semibold text-ink marker:content-none [&::-webkit-details-marker]:hidden">
          <span className="flex items-center justify-between gap-3">
            Adjust the plan
            <span className="text-sm font-medium text-muted">
              Move {rebalance}% · {los}-day stays · cut empty posts {vacancy} pts
            </span>
          </span>
        </summary>
        <div className="grid gap-6 border-t border-hairline px-4 py-5 md:grid-cols-3">
          <Slider
            label="Share of the waiting list to move"
            value={rebalance}
            min={0}
            max={40}
            step={1}
            suffix="%"
            onChange={setRebalance}
          />
          <Slider
            label="Target days in a bed"
            value={los}
            min={4}
            max={12}
            step={0.1}
            suffix=" days"
            onChange={setLos}
          />
          <Slider
            label="Empty-bed improvement"
            value={vacancy}
            min={0}
            max={5}
            step={0.5}
            suffix=" pts"
            onChange={setVacancy}
          />
        </div>
      </details>

      {loading ? <LoadingBlock label="Loading moves…" /> : null}
      {!loading && error ? <ErrorBlock message={error} onRetry={() => void load()} /> : null}
      {!loading && !error && !hero && live.length === 0 ? (
        <EmptyBlock
          title="No patient moves for this hospital"
          lede="Open Radar and pick another country or hospital network."
        />
      ) : null}

      {!loading && !error ? (
        <div className="space-y-6">
          {live.map((ticket, index) => (
            <DecisionCard
              key={ticket.ticket_id}
              decision={ticketDecision(ticket)}
              primary={index === 0 && !hero}
              busy={busy === ticket.ticket_id}
              approveLabel="Approve move"
              onApprove={() => void approveTicket(ticket)}
            />
          ))}

          {hero ? (
            <HeroMove
              plan={hero}
              busy={busy === hero.id}
              onApprove={() => void approvePlan(hero)}
            />
          ) : null}

          {alternates.length > 0 ? (
            <section>
              <h2 className="mb-3 text-base font-semibold text-muted">
                Other options
              </h2>
              <div className="space-y-3">
                {alternates.map((card) => (
                  <AlternateMove
                    key={card.id}
                    plan={card}
                    busy={busy === card.id}
                    onApprove={() => void approvePlan(card)}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function HeroMove({
  plan,
  busy,
  onApprove,
}: {
  plan: MovePlan;
  busy: boolean;
  onApprove: () => void;
}) {
  return (
    <article className="rounded-lg border border-action/30 bg-paper p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="text-base font-semibold text-muted">
          Best move today
        </p>
        <div className="flex items-center gap-2">
          <SourceBadge layer={plan.waitLayer} />
          {plan.tone ? <StatusChip tone={plan.tone as Strain} label={plan.toneLabel} /> : null}
        </div>
      </div>

      <p className="mt-4 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
        {plan.from}
        <span className="mx-2 font-normal text-muted">→</span>
        {plan.to}
      </p>

      <p className="mt-3 text-base leading-relaxed text-muted">
        <span className="font-semibold text-ink" title={METRIC_TITLES.wait}>
          {plan.fromWait.toFixed(1)} week wait
        </span>
        <span className="mx-2">→</span>
        <span className="font-semibold text-ink" title={METRIC_TITLES.wait}>
          {plan.toWait.toFixed(1)} week wait
        </span>
        <span className="mx-2 text-hairline">·</span>
        The sending hospital has the longer queue and the more tired staff.
        {plan.waitLayer === "L2" ? (
          <span className="mt-1 block text-sm">
            {plan.mixedClocks
              ? "These waits come from different official clocks or peer-country estimates — not identical standards."
              : "These waits come from official or peer-country published figures for each region."}
          </span>
        ) : null}
      </p>

      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-sm font-semibold text-muted">Beds freed</dt>
          <dd className="num mt-1 text-2xl font-semibold text-ink">
            {plan.beds.toLocaleString("en-GB")}
          </dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-muted">Wait time cut</dt>
          <dd className="num mt-1 text-2xl font-semibold text-ink">{weeks(plan.weeksCut)}</dd>
        </div>
      </dl>

      <p className="mt-4 text-base text-muted">
        Estimated savings{" "}
        <span className="num font-semibold text-saved">{gbp(plan.savings.money)}</span>
      </p>

      <div className="mt-6">
        <Button variant="primary" disabled={busy} onClick={onApprove}>
          {busy ? "Saving…" : "Approve move"}
        </Button>
      </div>
    </article>
  );
}

function AlternateMove({
  plan,
  busy,
  onApprove,
}: {
  plan: MovePlan;
  busy: boolean;
  onApprove: () => void;
}) {
  const waitDelta = Math.max(0, plan.fromWait - plan.toWait);
  return (
    <article className="rounded-lg border border-hairline bg-paper p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-base text-ink">
            <span className="font-semibold">{plan.from}</span>
            <span className="text-muted"> → </span>
            <span className="font-semibold">{plan.to}</span>
          </p>
          <p className="mt-1 text-base text-muted">
            {waitDelta.toFixed(1)} week shorter wait · {plan.beds.toLocaleString("en-GB")} beds ·{" "}
            {gbp(plan.savings.money)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SourceBadge layer={plan.waitLayer} />
          {plan.tone ? <StatusChip tone={plan.tone as Strain} label={plan.toneLabel} /> : null}
          <Button variant="secondary" disabled={busy} onClick={onApprove}>
            {busy ? "Saving…" : "Approve"}
          </Button>
        </div>
      </div>
    </article>
  );
}

function buildCards(sim: Sim | null, systemCode: string | null): MovePlan[] {
  if (!sim?.regional_spread?.length) return [];
  const spread = [...sim.regional_spread].sort((a, b) => b.before_wait - a.before_wait);
  const donors = spread.slice(0, 3);
  const receivers = [...spread].reverse();
  const gaps = donors.map((donor) => Math.max(0.4, donor.before_wait - receivers[0].before_wait));
  const total = gaps.reduce((sum, gap) => sum + gap, 0) || 1;

  const plans = donors
    .filter(
      (donor) =>
        !systemCode ||
        donor.system_code === systemCode ||
        receivers.some((row) => row.system_code === systemCode),
    )
    .map((donor, index) => {
      const receiver =
        receivers[index] && receivers[index].system_code !== donor.system_code
          ? receivers[index]
          : receivers[0];
      const share = gaps[index] / total;
      const tone = strainOf({
        burnout_index: donor.before_burnout,
        vacancy_rate_pct: null,
        elective_wait_weeks: donor.before_wait,
      });
      const beds = Math.max(1, Math.round(sim.beds_freed * share));
      const waitLayer =
        donor.wait_layer === "L2" || receiver.wait_layer === "L2" ? "L2" : "L1";
      const donorMetric = donor.wait_metric || "";
      const receiverMetric = receiver.wait_metric || "";
      const mixedClocks = Boolean(
        donorMetric && receiverMetric && donorMetric !== receiverMetric,
      );
      return {
        id: `${donor.system_code}-${receiver.system_code}`,
        type: "Patient move",
        tone,
        from: donor.name,
        to: receiver.name,
        fromCaption: `${donor.before_wait} week wait`,
        toCaption: `${receiver.before_wait} week wait`,
        why: "Patients wait longer here, and the staff are under more strain.",
        savings: {
          money: Math.round(sim.gbp_saved * share),
        },
        beds,
        weeksCut: sim.weeks_cut,
        fromWait: donor.before_wait,
        toWait: receiver.before_wait,
        fromCode: donor.system_code,
        toCode: receiver.system_code,
        waitLayer,
        mixedClocks,
      } satisfies MovePlan;
    });

  if (!systemCode) return plans;
  return [...plans].sort((a, b) => {
    const aHit = a.id.includes(systemCode) ? 0 : 1;
    const bHit = b.id.includes(systemCode) ? 0 : 1;
    return aHit - bHit;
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
      <span className="flex items-baseline justify-between text-sm font-semibold text-muted">
        {label}
        <span className="num text-base text-ink">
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
