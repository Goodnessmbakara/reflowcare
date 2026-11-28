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
      <div className="border-b border-slate-200 pb-5">
        <p className="eyebrow text-eco-teal">Ward Ops · Queue Rebalance Engine</p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal-deep sm:text-3xl">
          Capacity simulator
        </h1>
        <p className="mt-2 text-[15px] leading-[1.55] text-slate-600">
          Rebalance elective backlog, compress LOS, mitigate vacancies — unlock beds without new
          wings.
        </p>
      </div>

      {/* Flush 12-col split: Controls (5 cols) / Live KPIs + Eco (7 cols) */}
      <div className="grid divide-y divide-slate-200 border border-slate-200 bg-white lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        <div className="space-y-5 p-5 lg:col-span-5 lg:p-6">
          <label className="block text-sm">
            <span className="eyebrow text-slate-500">Country</span>
            <select
              value={iso3}
              onChange={(e) => setIso3(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full border border-slate-200 bg-white px-3 py-2 text-[15px] font-medium text-reflow-teal-deep"
            >
              {countries.map((c) => (
                <option key={c.iso3} value={c.iso3}>
                  {c.name} ({c.iso3})
                </option>
              ))}
            </select>
          </label>
          <Slider
            label="Backlog rebalanced"
            valueDisplay={`${rebalance}%`}
            min={0}
            max={40}
            value={rebalance}
            onChange={setRebalance}
          />
          <Slider
            label="LOS target"
            valueDisplay={`${los}d`}
            min={4}
            max={12}
            step={0.1}
            value={los}
            onChange={setLos}
          />
          <Slider
            label="Vacancy cut"
            valueDisplay={`${vacancy}%`}
            min={0}
            max={5}
            step={0.5}
            value={vacancy}
            onChange={setVacancy}
          />
          <button
            type="button"
            onClick={commit}
            className="min-h-[44px] w-full bg-reflow-teal py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-reflow-teal-deep"
          >
            Commit rebalance (Ward Ops)
          </button>
          {msg && <p className="font-mono text-xs text-slate-600">{msg}</p>}
        </div>

        <div className="flex flex-col justify-between lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-200 bg-mist/50 px-5 py-4 lg:px-6">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-base font-bold text-reflow-teal">Live outputs</h2>
              <SourceBadge layer="L1" />
              <SourceBadge layer="L2" />
            </div>
            <span className="font-mono text-xs text-slate-500">{iso3}</span>
          </div>

          {result ? (
            <div className="flex flex-1 flex-col justify-between">
              <dl className="grid grid-cols-2 divide-x divide-y divide-slate-200 sm:grid-cols-4 sm:divide-y-0">
                <Stat
                  label="Wait spread"
                  value={`${result.current_wait_high}w → ${result.new_wait_high}w`}
                />
                <Stat label="Beds freed" value={String(result.beds_freed)} />
                <Stat label="Burnout Δ" value={String(result.burnout_delta)} />
                <Stat label="£ saved" value={`£${Number(result.gbp_saved).toLocaleString()}`} />
              </dl>

              <div className="grid grid-cols-3 divide-x divide-slate-200 border-t border-slate-200 bg-eco-teal/5">
                <div className="p-4 lg:p-5">
                  <p className="eyebrow text-slate-500">Electricity</p>
                  <p className="metric-num mt-1 text-base text-eco-teal sm:text-lg">
                    {result.eco.kwh.toLocaleString()} kWh
                  </p>
                </div>
                <div className="p-4 lg:p-5">
                  <p className="eyebrow text-slate-500">Water</p>
                  <p className="metric-num mt-1 text-base text-eco-teal sm:text-lg">
                    {result.eco.liters.toLocaleString()} L
                  </p>
                </div>
                <div className="p-4 lg:p-5">
                  <p className="eyebrow text-slate-500">Waste cut</p>
                  <p className="metric-num mt-1 text-base text-eco-teal sm:text-lg">
                    {result.eco.waste_kg} kg
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <p className="p-6 text-sm text-slate-500">Adjust sliders…</p>
          )}
        </div>
      </div>

      {result && result.regional_spread?.length > 0 && (
        <section className="border border-slate-200 bg-white p-5 lg:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal">
                Before vs. after regional wait compression (
                <span className="font-mono">{result.iso3}</span>)
              </h2>
              <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
                Spread narrows from {result.current_wait_low}w–{result.current_wait_high}w to{" "}
                {result.new_wait_low}w–{result.new_wait_high}w
              </p>
            </div>
            <SourceBadge layer="L1" />
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer>
              <BarChart data={result.regional_spread} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="system_code" tick={{ fontSize: 10 }} />
                <YAxis width={34} unit="w" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="before_wait" name="Before (weeks)" fill="#9e2f36" radius={[2, 2, 0, 0]} />
                <Bar dataKey="after_wait" name="After rebalance (weeks)" fill="#004058" radius={[2, 2, 0, 0]} />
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
  valueDisplay,
  min,
  max,
  step = 1,
  value,
  onChange,
}: {
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block text-sm">
      <div className="flex items-center justify-between">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="metric-num text-sm text-reflow-teal">{valueDisplay}</span>
      </div>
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
    <div className="p-4 lg:p-5">
      <dt className="eyebrow text-slate-500">{label}</dt>
      <dd className="metric-num mt-1.5 break-words text-lg text-reflow-teal sm:text-xl">{value}</dd>
    </div>
  );
}
