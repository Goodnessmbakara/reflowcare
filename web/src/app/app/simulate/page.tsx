"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAssumptions } from "@/lib/assumptions-context";
import { useRole } from "@/lib/role-context";
import { SourceBadge } from "@/components/SourceBadge";

function SimulateInner() {
  const params = useSearchParams();
  const { role, requireRole } = useRole();
  const { assumptions } = useAssumptions();
  const [iso3, setIso3] = useState(params.get("iso3") || "GBR");
  const [rebalance, setRebalance] = useState(20);
  const [los, setLos] = useState(5.5);
  const [vacancy, setVacancy] = useState(2);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    api
      .simulate({
        iso3,
        rebalance_pct: rebalance,
        los_target_days: los,
        vacancy_reduction_pct: vacancy,
        assumptions,
        role,
        commit: false,
      })
      .then(setResult)
      .catch(() => undefined);
  }, [iso3, rebalance, los, vacancy, assumptions, role]);

  async function commit() {
    setMsg(null);
    if (!requireRole("ward_ops", "Commit rebalance")) {
      try {
        await api.simulate({
          iso3,
          rebalance_pct: rebalance,
          los_target_days: los,
          vacancy_reduction_pct: vacancy,
          assumptions,
          role,
          commit: true,
        });
      } catch {
        /* 403 expected — audit written server-side */
      }
      return;
    }
    try {
      const r = await api.simulate({
        iso3,
        rebalance_pct: rebalance,
        los_target_days: los,
        vacancy_reduction_pct: vacancy,
        assumptions,
        role,
        commit: true,
      });
      setResult(r);
      setMsg("Rebalance committed — audit row written.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Commit failed");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-reflow-teal-deep">Capacity simulator</h1>
        <p className="text-sm text-slate-500">
          Rebalance elective backlog, compress LOS, mitigate vacancies — unlock beds without new wings.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-5 rounded-lg border border-slate-200 bg-white p-4">
          <label className="block text-sm">
            <span className="font-medium">Country (ISO3)</span>
            <input
              value={iso3}
              maxLength={3}
              onChange={(e) => setIso3(e.target.value.toUpperCase())}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 px-3 py-2 text-base sm:text-sm"
            />
          </label>
          <Slider label={`Backlog rebalanced ${rebalance}%`} min={0} max={40} value={rebalance} onChange={setRebalance} />
          <Slider label={`LOS target ${los}d`} min={4} max={12} step={0.1} value={los} onChange={setLos} />
          <Slider label={`Vacancy cut ${vacancy}%`} min={0} max={5} step={0.5} value={vacancy} onChange={setVacancy} />
          <button
            type="button"
            onClick={commit}
            className="min-h-[44px] w-full rounded-lg bg-reflow-teal py-2.5 text-sm font-bold text-white"
          >
            Commit rebalance (Ward Ops)
          </button>
          {msg && <p className="text-xs text-slate-600">{msg}</p>}
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center gap-2">
            <h2 className="text-sm font-bold text-reflow-teal">Live outputs</h2>
            <SourceBadge layer="L1" />
            <SourceBadge layer="L2" />
          </div>
          {result ? (
            <dl className="grid grid-cols-2 gap-3">
              <Stat label="New wait (high)" value={`${result.new_wait_high}w`} />
              <Stat label="Beds freed" value={String(result.beds_freed)} />
              <Stat label="Burnout Δ" value={String(result.burnout_delta)} />
              <Stat label="£ saved" value={`£${Number(result.gbp_saved).toLocaleString()}`} />
            </dl>
          ) : (
            <p className="text-sm text-slate-500">Adjust sliders…</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SimulatePage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
      <SimulateInner />
    </Suspense>
  );
}

function Slider({
  label,
  min,
  max,
  step = 1,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 h-2 w-full cursor-pointer accent-reflow-teal"
      />
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-mist p-3">
      <dt className="text-[10px] uppercase text-slate-500">{label}</dt>
      <dd className="metric-num break-words text-lg text-reflow-teal sm:text-xl">{value}</dd>
    </div>
  );
}
