"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/api";
import { useAssumptions } from "@/lib/assumptions-context";
import { useRole } from "@/lib/role-context";
import { SourceBadge } from "@/components/SourceBadge";

type CountryOpt = { iso3: string; name: string };

type SimResult = {
  iso3: string;
  current_wait_high: number;
  current_wait_low: number;
  new_wait_high: number;
  new_wait_low: number;
  weeks_cut: number;
  beds_freed: number;
  burnout_delta: number;
  gbp_saved: number;
  eco: { kwh: number; liters: number; waste_kg: number };
  regional_spread: {
    system_code: string;
    name: string;
    before_wait: number;
    after_wait: number;
  }[];
};

function SimulateInner() {
  const params = useSearchParams();
  const { role, requireRole } = useRole();
  const { assumptions } = useAssumptions();
  const [countries, setCountries] = useState<CountryOpt[]>([
    { iso3: "GBR", name: "United Kingdom" },
  ]);
  const [iso3, setIso3] = useState(params.get("iso3") || "GBR");
  const [rebalance, setRebalance] = useState(20);
  const [los, setLos] = useState(5.5);
  const [vacancy, setVacancy] = useState(2);
  const [result, setResult] = useState<SimResult | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    api
      .countries()
      .then((list) => {
        if (list.length > 0) setCountries(list);
      })
      .catch(() => undefined);
  }, []);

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
      .then((d) => setResult(d as unknown as SimResult))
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
      const r = (await api.simulate({
        iso3,
        rebalance_pct: rebalance,
        los_target_days: los,
        vacancy_reduction_pct: vacancy,
        assumptions,
        role,
        commit: true,
      })) as unknown as SimResult;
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
            <span className="font-medium text-slate-700">Country</span>
            <select
              value={iso3}
              onChange={(e) => setIso3(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-reflow-teal-deep"
            >
              {countries.map((c) => (
                <option key={c.iso3} value={c.iso3}>
                  {c.name} ({c.iso3})
                </option>
              ))}
            </select>
          </label>
          <Slider
            label={`Backlog rebalanced ${rebalance}%`}
            min={0}
            max={40}
            value={rebalance}
            onChange={setRebalance}
          />
          <Slider
            label={`LOS target ${los}d`}
            min={4}
            max={12}
            step={0.1}
            value={los}
            onChange={setLos}
          />
          <Slider
            label={`Vacancy cut ${vacancy}%`}
            min={0}
            max={5}
            step={0.5}
            value={vacancy}
            onChange={setVacancy}
          />
          <button
            type="button"
            onClick={commit}
            className="min-h-[44px] w-full rounded-lg bg-reflow-teal py-2.5 text-sm font-semibold text-white hover:bg-reflow-teal-deep"
          >
            Commit rebalance (Ward Ops)
          </button>
          {msg && <p className="text-xs text-slate-600">{msg}</p>}
        </div>

        <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-reflow-teal">Live outputs</h2>
            <SourceBadge layer="L1" />
            <SourceBadge layer="L2" />
          </div>
          {result ? (
            <>
              <dl className="grid grid-cols-2 gap-3">
                <Stat
                  label="Wait spread (high → new)"
                  value={`${result.current_wait_high}w → ${result.new_wait_high}w`}
                />
                <Stat label="Beds freed" value={String(result.beds_freed)} />
                <Stat label="Burnout Δ" value={String(result.burnout_delta)} />
                <Stat label="£ saved" value={`£${Number(result.gbp_saved).toLocaleString()}`} />
              </dl>
              <div className="grid grid-cols-3 gap-2 rounded-md border border-eco-teal/25 bg-eco-teal/5 p-3 text-xs">
                <div>
                  <p className="text-[10px] uppercase text-slate-500">Electricity</p>
                  <p className="metric-num text-eco-teal">{result.eco.kwh.toLocaleString()} kWh</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-slate-500">Water</p>
                  <p className="metric-num text-eco-teal">{result.eco.liters.toLocaleString()} L</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-slate-500">Waste cut</p>
                  <p className="metric-num text-eco-teal">{result.eco.waste_kg} kg</p>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">Adjust sliders…</p>
          )}
        </div>
      </div>

      {result && result.regional_spread?.length > 0 && (
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-reflow-teal">
                Before vs. after regional wait compression ({result.iso3})
              </h2>
              <p className="text-[11px] text-slate-500">
                Spread narrows from {result.current_wait_low}w–{result.current_wait_high}w to{" "}
                {result.new_wait_low}w–{result.new_wait_high}w
              </p>
            </div>
            <SourceBadge layer="L1" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer>
              <BarChart data={result.regional_spread} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="system_code" tick={{ fontSize: 10 }} />
                <YAxis width={34} unit="w" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="before_wait" name="Before (weeks)" fill="#9e2f36" radius={[4, 4, 0, 0]} />
                <Bar dataKey="after_wait" name="After rebalance (weeks)" fill="#004058" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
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
