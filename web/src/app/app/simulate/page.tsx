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
import { DataLegend, Metric, PageHero, PrimaryButton } from "@/components/ui";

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
    <div className="space-y-16">
      <PageHero
        title="Capacity simulator"
        description="Rebalance elective backlog, compress LOS, mitigate vacancies — unlock beds without new wings."
      />

      <div className="grid gap-16 lg:grid-cols-2">
        <div className="space-y-8 border-t border-[var(--hairline)] pt-10 lg:border-t-0 lg:pt-0">
          <label className="block">
            <span className="section-label">Country</span>
            <select
              value={iso3}
              onChange={(e) => setIso3(e.target.value)}
              className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--hairline)] bg-white px-3 py-2 text-[17px] font-medium text-reflow-teal-deep"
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
          <PrimaryButton type="button" onClick={commit} className="w-full sm:w-auto">
            Commit rebalance (ward ops)
          </PrimaryButton>
          {msg && <p className="text-[17px] text-slate-500">{msg}</p>}
        </div>

        <div className="border-t border-[var(--hairline)] pt-10 lg:pt-0">
          <p className="section-label">Live outputs</p>
          {result ? (
            <>
              <div className="mt-6 grid gap-8 sm:grid-cols-2">
                <Metric
                  label="Wait spread (high → new)"
                  value={`${result.current_wait_high}w → ${result.new_wait_high}w`}
                  size="sm"
                />
                <Metric label="Beds freed" value={result.beds_freed} size="sm" />
                <Metric label="Burnout change" value={String(result.burnout_delta)} size="sm" />
                <Metric
                  label="£ saved"
                  value={`£${Number(result.gbp_saved).toLocaleString()}`}
                  size="sm"
                />
              </div>
              <div className="mt-10 grid gap-8 sm:grid-cols-3">
                <Metric
                  label="Electricity"
                  value={`${result.eco.kwh.toLocaleString()} kWh`}
                  tone="eco"
                  size="sm"
                />
                <Metric
                  label="Water"
                  value={`${result.eco.liters.toLocaleString()} L`}
                  tone="eco"
                  size="sm"
                />
                <Metric
                  label="Waste cut"
                  value={`${result.eco.waste_kg} kg`}
                  tone="eco"
                  size="sm"
                />
              </div>
              <DataLegend className="mt-10" />
            </>
          ) : (
            <p className="mt-4 text-[17px] text-slate-500">Adjust sliders to preview outcomes.</p>
          )}
        </div>
      </div>

      {result && result.regional_spread?.length > 0 && (
        <section className="border-t border-[var(--hairline)] pt-14">
          <p className="section-label">Regional compression</p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
            Before vs. after ({result.iso3})
          </h2>
          <p className="mt-2 text-[17px] text-slate-500">
            Spread narrows from {result.current_wait_low}w–{result.current_wait_high}w to{" "}
            {result.new_wait_low}w–{result.new_wait_high}w
          </p>
          <div className="mt-8 h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={result.regional_spread} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                <CartesianGrid stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="system_code" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis width={34} unit="w" tick={{ fontSize: 11, fill: "#94a3b8" }} />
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
    <label className="block">
      <span className="text-[17px] font-medium text-reflow-teal-deep">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-3 h-2 w-full cursor-pointer accent-reflow-teal"
      />
    </label>
  );
}