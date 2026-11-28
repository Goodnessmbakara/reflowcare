"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/api";
import { SourceBadge } from "@/components/SourceBadge";

type OverviewCountry = {
  iso3: string;
  name: string;
  income_group?: string;
  healthcare_model?: string;
  wait_weeks: number;
  spend: number;
  ed_4hr: number;
  burnout: number | null;
  vacancy: number | null;
  international_recruit_pct: number | null;
};

type FrontierPoint = {
  iso3: string;
  name: string;
  x_spend: number;
  y_wait: number;
  ed_4hr?: number;
  burnout?: number | null;
  vacancy?: number | null;
  income_group?: string;
};

type ShockRow = {
  year: string | number;
  uk_wait: number | null;
  deu_wait: number | null;
  uk_ed_4hr: number | null;
  deu_ed_4hr: number | null;
  uk_burnout: number | null;
  deu_burnout: number | null;
};

type WorkforceRow = {
  iso3: string;
  name: string;
  vacancy: number | null;
  burnout: number | null;
  international_recruit_pct: number | null;
  ed_4hr: number;
};

type MlModel = {
  name: string;
  target: string;
  horizon: string;
  r2: number;
  mae: number;
  n_train: number;
  n_test: number;
  features: {
    feature: string;
    label: string;
    weight: number;
    importance_pct: number;
  }[];
};

type OverviewPayload = {
  countries?: OverviewCountry[];
  frontier?: FrontierPoint[];
  filters?: {
    years?: number[];
    quarters?: number[];
    income_groups?: string[];
    healthcare_models?: string[];
  };
  vacancy_burnout_r?: number;
  spend_wait_r?: number;
  traps?: { id: number; title: string; detail: string }[];
  shock?: {
    uk?: Record<string, number | null>;
    deu?: Record<string, number | null>;
  };
  shock_comparison?: ShockRow[];
  workforce_talent?: WorkforceRow[];
  ml_models?: {
    elective_wait_t2?: MlModel;
    ed_4hr_t2?: MlModel;
  } | null;
  who_2030_shortfall?: {
    millions: number;
    year: number;
    note: string;
  };
};

function shockFromMaps(shock?: OverviewPayload["shock"]): ShockRow[] {
  const years = ["2019", "2021", "2024"];
  return years.map((year) => ({
    year,
    uk_wait: shock?.uk?.[year] ?? null,
    deu_wait: shock?.deu?.[year] ?? null,
    uk_ed_4hr: null,
    deu_ed_4hr: null,
    uk_burnout: null,
    deu_burnout: null,
  }));
}

function workforceFromCountries(countries: OverviewCountry[]): WorkforceRow[] {
  return countries
    .filter((c) => c.vacancy != null && c.burnout != null)
    .map((c) => ({
      iso3: c.iso3,
      name: c.name,
      vacancy: c.vacancy,
      burnout: c.burnout,
      international_recruit_pct: c.international_recruit_pct,
      ed_4hr: c.ed_4hr,
    }))
    .sort(
      (a, b) =>
        Number(b.international_recruit_pct || 0) - Number(a.international_recruit_pct || 0),
    );
}

function frontierFromCountries(countries: OverviewCountry[]): FrontierPoint[] {
  return countries
    .filter((c) => Number.isFinite(c.spend) && Number.isFinite(c.wait_weeks))
    .map((c) => ({
      iso3: c.iso3,
      name: c.name,
      x_spend: c.spend,
      y_wait: c.wait_weeks,
      ed_4hr: c.ed_4hr,
      burnout: c.burnout,
      vacancy: c.vacancy,
      income_group: c.income_group,
    }));
}

const DEFAULT_WHO = {
  millions: 11,
  year: 2030,
  note: "WHO projects ~11M global health-worker shortfall by 2030 — intensifying international recruitment pressure.",
};

export default function OverviewPage() {
  const [raw, setRaw] = useState<OverviewPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [year, setYear] = useState<number>(2024);
  const [quarter, setQuarter] = useState<string>("");
  const [incomeGroup, setIncomeGroup] = useState<string>("");
  const [healthcareModel, setHealthcareModel] = useState<string>("");

  useEffect(() => {
    let active = true;
    api
      .overview({
        year,
        quarter: quarter ? Number(quarter) : undefined,
        income_group: incomeGroup || undefined,
        healthcare_model: healthcareModel || undefined,
      })
      .then((d) => {
        if (active) setRaw(d as OverviewPayload);
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Failed to load");
      });
    return () => {
      active = false;
    };
  }, [year, quarter, incomeGroup, healthcareModel]);

  const data = useMemo(() => {
    if (!raw) return null;
    const countries = raw.countries || [];
    const frontier =
      (raw.frontier && raw.frontier.length > 0
        ? raw.frontier
        : frontierFromCountries(countries)
      ).filter((p) => Number.isFinite(p.x_spend) && Number.isFinite(p.y_wait));
    const workforce =
      raw.workforce_talent && raw.workforce_talent.length > 0
        ? raw.workforce_talent
        : workforceFromCountries(countries);
    const shockComparison =
      raw.shock_comparison && raw.shock_comparison.length > 0
        ? raw.shock_comparison
        : shockFromMaps(raw.shock);
    const incomeGroups =
      raw.filters?.income_groups?.length
        ? raw.filters.income_groups
        : Array.from(
            new Set(countries.map((c) => c.income_group).filter(Boolean) as string[]),
          ).sort();
    const healthcareModels =
      raw.filters?.healthcare_models?.length
        ? raw.filters.healthcare_models
        : Array.from(
            new Set(countries.map((c) => c.healthcare_model).filter(Boolean) as string[]),
          ).sort();
    const years = raw.filters?.years?.length ? raw.filters.years : [2018, 2019, 2020, 2021, 2022, 2023, 2024];
    const quarters = raw.filters?.quarters?.length ? raw.filters.quarters : [1, 2, 3, 4];
    const ml = raw.ml_models && typeof raw.ml_models === "object" ? raw.ml_models : null;

    return {
      countries,
      frontier,
      workforce,
      shockComparison,
      incomeGroups,
      healthcareModels,
      years,
      quarters,
      vacancy_burnout_r: raw.vacancy_burnout_r ?? 0,
      spend_wait_r: raw.spend_wait_r ?? 0,
      traps: raw.traps || [],
      ml,
      who: raw.who_2030_shortfall || DEFAULT_WHO,
    };
  }, [raw]);

  if (error) return <p className="text-sm text-health-red">{error}</p>;
  if (!data) return <p className="text-sm text-slate-500">Loading overview…</p>;

  const topTalent = data.workforce.slice(0, 8);
  const mlModels = [data.ml?.elective_wait_t2, data.ml?.ed_4hr_t2].filter(
    (m): m is MlModel => Boolean(m && Array.isArray(m.features)),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="eyebrow text-eco-teal">32-Country Telemetry · 212 Systems</p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal-deep sm:text-3xl">
            Global overview
          </h1>
          <p className="mt-2 text-[15px] leading-[1.55] text-slate-600">
            Pandemic shock, spend-vs-capacity frontier, workforce pressure, ML forecast metrics, and
            the 5 data traps.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SourceBadge layer="L1" />
          <SourceBadge layer="L2" />
        </div>
      </div>

      {/* Flush Filter Bar */}
      <section className="grid divide-y divide-slate-200 border border-slate-200 bg-white sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-5">
        <label className="block p-4 text-xs">
          <span className="eyebrow text-slate-500">Year</span>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="mt-1.5 min-h-[38px] w-full border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-medium text-reflow-teal-deep tabular-nums"
          >
            {data.years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
        <label className="block p-4 text-xs">
          <span className="eyebrow text-slate-500">Quarter</span>
          <select
            value={quarter}
            onChange={(e) => setQuarter(e.target.value)}
            className="mt-1.5 min-h-[38px] w-full border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-medium text-reflow-teal-deep"
          >
            <option value="">All quarters</option>
            {data.quarters.map((q) => (
              <option key={q} value={String(q)}>
                Q{q}
              </option>
            ))}
          </select>
        </label>
        <label className="block p-4 text-xs">
          <span className="eyebrow text-slate-500">Income group</span>
          <select
            value={incomeGroup}
            onChange={(e) => setIncomeGroup(e.target.value)}
            className="mt-1.5 min-h-[38px] w-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-reflow-teal-deep"
          >
            <option value="">All income groups</option>
            {data.incomeGroups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
        <label className="block p-4 text-xs">
          <span className="eyebrow text-slate-500">Health system type</span>
          <select
            value={healthcareModel}
            onChange={(e) => setHealthcareModel(e.target.value)}
            className="mt-1.5 min-h-[38px] w-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-reflow-teal-deep"
          >
            <option value="">All system types</option>
            {data.healthcareModels.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end p-4">
          <button
            type="button"
            onClick={() => {
              setYear(2024);
              setQuarter("");
              setIncomeGroup("");
              setHealthcareModel("");
            }}
            className="min-h-[38px] w-full border border-slate-200 bg-mist px-3 py-1.5 font-mono text-xs font-medium text-reflow-teal tabular-nums hover:bg-slate-100"
          >
            Reset ({data.countries.length} countries)
          </button>
        </div>
      </section>

      {/* Spend vs Capacity Frontier */}
      <section className="border border-slate-200 bg-white p-5 lg:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal">
              Spend vs. capacity efficiency frontier ({year}
              {quarter ? ` Q${quarter}` : ""})
            </h2>
            <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
              X: health spend / cap (USD) · Y: elective wait (weeks) · Money alone doesn’t buy capacity
              (r = {data.spend_wait_r})
            </p>
          </div>
          <SourceBadge layer="L1" />
        </div>
        <div className="h-72 w-full min-w-0 sm:h-80">
          {data.frontier.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <ScatterChart margin={{ top: 8, right: 16, bottom: 22, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  dataKey="x_spend"
                  name="Spend"
                  unit="$"
                  tick={{ fontSize: 11 }}
                  label={{
                    value: "Health spend / cap (USD)",
                    position: "insideBottom",
                    offset: -12,
                    fontSize: 11,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="y_wait"
                  name="Wait"
                  unit="w"
                  width={38}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload as FrontierPoint;
                    return (
                      <div className="border border-slate-200 bg-white p-2.5 text-xs shadow-sm">
                        <p className="font-semibold text-reflow-teal-deep">
                          {pt.name} <span className="font-mono">({pt.iso3})</span>
                        </p>
                        <p className="font-mono text-slate-600 tabular-nums">
                          Spend: ${pt.x_spend.toLocaleString()}
                        </p>
                        <p className="font-mono text-slate-600 tabular-nums">Wait: {pt.y_wait}w</p>
                        {pt.ed_4hr != null && (
                          <p className="font-mono text-slate-600 tabular-nums">
                            ED 4-hr: {pt.ed_4hr}%
                          </p>
                        )}
                      </div>
                    );
                  }}
                />
                <Scatter data={data.frontier} fill="#004058" name="Countries" isAnimationActive={false} />
              </ScatterChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              No frontier points for this filter.
            </div>
          )}
        </div>
      </section>

      {/* Pandemic Shock & Recovery */}
      <section className="border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4 lg:px-6">
          <div>
            <h2 className="font-display text-lg font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal">
              Pandemic shock &amp; recovery tracker (2019 · 2021 · 2024)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              UK divergence cliff vs. Germany recovery across elective wait, ED 4-hr compliance, and
              burnout
            </p>
          </div>
          <SourceBadge layer="L1" />
        </div>
        <div className="grid divide-y divide-slate-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          <div className="p-5 lg:p-6">
            <div className="h-60 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={data.shockComparison} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                  <YAxis width={36} unit="w" tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="uk_wait" name="UK Wait (w)" fill="#9e2f36" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="deu_wait" name="Germany Wait (w)" fill="#0f8a7a" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="overflow-x-auto p-5 lg:p-6">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-mist font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Year</th>
                  <th className="px-3 py-2.5">UK Wait / ED / Burnout</th>
                  <th className="px-3 py-2.5">Germany Wait / ED / Burnout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.shockComparison.map((row) => (
                  <tr key={String(row.year)}>
                    <td className="px-3 py-3 font-mono font-semibold text-reflow-teal-deep tabular-nums">
                      {row.year}
                    </td>
                    <td className="metric-num px-3 py-3 text-health-red">
                      {row.uk_wait ?? "—"}w · {row.uk_ed_4hr ?? "—"}% · {row.uk_burnout ?? "—"}
                    </td>
                    <td className="metric-num px-3 py-3 text-eco-teal">
                      {row.deu_wait ?? "—"}w · {row.deu_ed_4hr ?? "—"}% · {row.deu_burnout ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Flush 2-col split: Workforce pressure & International talent stabilizer */}
      <section className="grid divide-y divide-slate-200 border border-slate-200 bg-white lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <div className="p-5 lg:p-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal">
                Workforce pressure: vacancy → burnout
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Correlation across causal Q4-filled observations:{" "}
                <span className="metric-num text-reflow-teal">r = {data.vacancy_burnout_r}</span>
              </p>
            </div>
            <SourceBadge layer="L1" />
          </div>
          <div className="h-60 w-full min-w-0">
            {data.workforce.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <ScatterChart margin={{ top: 8, right: 12, bottom: 20, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    dataKey="vacancy"
                    name="Vacancy"
                    unit="%"
                    tick={{ fontSize: 11 }}
                    label={{ value: "Vacancy rate (%)", position: "insideBottom", offset: -10, fontSize: 11 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="burnout"
                    name="Burnout"
                    width={36}
                    tick={{ fontSize: 11 }}
                    domain={["auto", "auto"]}
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as WorkforceRow;
                      return (
                        <div className="border border-slate-200 bg-white p-2 text-xs shadow-sm">
                          <p className="font-semibold text-reflow-teal-deep">{pt.name}</p>
                          <p className="font-mono text-slate-600 tabular-nums">Vacancy: {pt.vacancy}%</p>
                          <p className="font-mono text-slate-600 tabular-nums">Burnout: {pt.burnout}</p>
                          <p className="font-mono text-slate-600 tabular-nums">
                            Intl recruit: {pt.international_recruit_pct}%
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Scatter data={data.workforce} fill="#0f8a7a" name="Workforce" isAnimationActive={false} />
                </ScatterChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Workforce points unavailable for this filter.
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between">
          <div className="p-5 lg:p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal">
                  International talent stabilizer (top countries)
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Share of clinical workforce recruited internationally (
                  <code>international_recruit_pct</code>)
                </p>
              </div>
              <SourceBadge layer="L1" />
            </div>
            <div className="space-y-2.5">
              {topTalent.map((row) => (
                <div key={row.iso3} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <Link
                      href={`/app/country/${row.iso3}`}
                      className="font-medium text-reflow-teal-deep hover:underline"
                    >
                      {row.name} <span className="font-mono text-slate-500">({row.iso3})</span>
                    </Link>
                    <span className="metric-num text-reflow-teal">
                      {row.international_recruit_pct ?? "—"}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden bg-slate-100">
                    <div
                      className="h-full bg-eco-teal"
                      style={{
                        width: `${Math.min(100, Number(row.international_recruit_pct || 0) * 2)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
              {topTalent.length === 0 && (
                <p className="text-xs text-slate-500">No international-recruit rows in this response.</p>
              )}
            </div>
          </div>

          <div className="border-t border-slate-200 bg-eco-teal/5 px-5 py-4 lg:px-6">
            <div className="flex items-center gap-2">
              <SourceBadge layer="L2" />
              <span className="font-mono text-xs font-semibold text-reflow-teal-deep tabular-nums">
                WHO ~{data.who.millions}M shortfall by {data.who.year}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">{data.who.note}</p>
          </div>
        </div>
      </section>

      {/* ML Forecaster: single bordered section with flush 2-col divider (no nested cards) */}
      <section className="border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4 lg:px-6">
          <div>
            <h2 className="font-display text-lg font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal">
              Interpretable 2-quarter ML forecaster (Ridge regression, train ≤2022 · test ≥2023)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Chronological out-of-sample evaluation on causal Q4-filled regional panels
            </p>
          </div>
          <SourceBadge layer="L1" />
        </div>
        {mlModels.length > 0 ? (
          <div className="grid divide-y divide-slate-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            {mlModels.map((model) => (
              <div key={model.target} className="bg-mist/25 p-5 lg:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-bold text-reflow-teal-deep">
                      {model.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                      Target: {model.target} ({model.horizon}) · n_train={model.n_train}, n_test=
                      {model.n_test}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <span className="border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-reflow-teal tabular-nums">
                      R² {model.r2}
                    </span>
                    <span className="border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-eco-teal tabular-nums">
                      MAE {model.mae}
                    </span>
                  </div>
                </div>
                <div className="mt-4 space-y-2.5">
                  {model.features.map((f) => (
                    <div key={f.feature} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">{f.label}</span>
                        <span className="metric-num text-slate-600">
                          {f.importance_pct}% (w={f.weight > 0 ? `+${f.weight}` : f.weight})
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden bg-slate-200">
                        <div
                          className="h-full bg-reflow-teal"
                          style={{ width: `${Math.min(100, f.importance_pct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="bg-amber-50 px-5 py-3 text-xs text-amber-900">
            ML metrics are not in this API response yet. Redeploy/restart the FastAPI backend to the
            latest `build_overview` (with ridge models) to populate this panel.
          </p>
        )}
      </section>

      {/* 5 Mandatory Data Traps */}
      <section>
        <h2 className="mb-3 font-display text-lg font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal">
          5 mandatory data traps
        </h2>
        <div className="grid divide-y divide-slate-200 border border-slate-200 bg-white md:grid-cols-2 md:divide-x md:divide-y-0">
          {data.traps.map((t, idx) => (
            <div
              key={t.id}
              className={`p-5 ${idx >= 2 ? "md:border-t md:border-slate-200" : ""} ${
                t.id === 1 ? "bg-health-red/5" : "bg-white"
              }`}
            >
              <p className="eyebrow text-slate-500">Trap {t.id}</p>
              <h3 className="mt-1.5 font-display text-base font-bold text-reflow-teal-deep">
                {t.title}
              </h3>
              <p className="mt-1.5 text-[14px] leading-[1.55] text-slate-600">{t.detail}</p>
            </div>
          ))}
          {data.traps.length === 0 && (
            <p className="p-5 text-xs text-slate-500">Trap details unavailable from API.</p>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-display text-lg font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal">
          Open a country
        </h2>
        <div className="flex flex-wrap gap-2">
          {data.countries.map((c) => (
            <Link
              key={c.iso3}
              href={`/app/country/${c.iso3}`}
              className="inline-flex min-h-[38px] items-center gap-1.5 border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-reflow-teal hover:bg-mist"
            >
              <span>{c.name}</span>
              <span className="font-mono text-[11px] text-slate-400">{c.iso3}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
