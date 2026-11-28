"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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
  ed_4hr: number;
  burnout?: number | null;
  vacancy?: number | null;
};

type ShockRow = {
  year: string;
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

type Overview = {
  countries: OverviewCountry[];
  frontier: FrontierPoint[];
  filters: {
    years: number[];
    quarters: number[];
    income_groups: string[];
    healthcare_models: string[];
  };
  vacancy_burnout_r: number;
  spend_wait_r: number;
  traps: { id: number; title: string; detail: string }[];
  shock_comparison: ShockRow[];
  workforce_talent: WorkforceRow[];
  ml_models: {
    elective_wait_t2: MlModel;
    ed_4hr_t2: MlModel;
  };
  who_2030_shortfall: {
    millions: number;
    year: number;
    note: string;
  };
};

export default function OverviewPage() {
  const [data, setData] = useState<Overview | null>(null);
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
        if (active) setData(d as unknown as Overview);
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Failed to load");
      });
    return () => {
      active = false;
    };
  }, [year, quarter, incomeGroup, healthcareModel]);

  if (error) return <p className="text-sm text-health-red">{error}</p>;
  if (!data) return <p className="text-sm text-slate-500">Loading overview…</p>;

  const topTalent = data.workforce_talent.slice(0, 8);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-reflow-teal-deep">Global overview</h1>
          <p className="mt-1 text-sm text-slate-500">
            Pandemic shock, spend-vs-capacity frontier, workforce pressure, ML forecast metrics, and the 5 data traps.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SourceBadge layer="L1" />
          <SourceBadge layer="L2" />
        </div>
      </div>

      {/* Interactive FR-1 Filter Bar */}
      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="block text-xs">
            <span className="font-semibold text-slate-600">Year</span>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="mt-1 min-h-[38px] w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-reflow-teal-deep"
            >
              {data.filters.years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs">
            <span className="font-semibold text-slate-600">Quarter</span>
            <select
              value={quarter}
              onChange={(e) => setQuarter(e.target.value)}
              className="mt-1 min-h-[38px] w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-reflow-teal-deep"
            >
              <option value="">All quarters</option>
              {data.filters.quarters.map((q) => (
                <option key={q} value={String(q)}>
                  Q{q}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs">
            <span className="font-semibold text-slate-600">Income group</span>
            <select
              value={incomeGroup}
              onChange={(e) => setIncomeGroup(e.target.value)}
              className="mt-1 min-h-[38px] w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-reflow-teal-deep"
            >
              <option value="">All income groups</option>
              {data.filters.income_groups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs">
            <span className="font-semibold text-slate-600">Health system type</span>
            <select
              value={healthcareModel}
              onChange={(e) => setHealthcareModel(e.target.value)}
              className="mt-1 min-h-[38px] w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-reflow-teal-deep"
            >
              <option value="">All system types</option>
              {data.filters.healthcare_models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                setYear(2024);
                setQuarter("");
                setIncomeGroup("");
                setHealthcareModel("");
              }}
              className="min-h-[38px] w-full rounded-md border border-slate-200 bg-mist px-3 py-1.5 text-xs font-semibold text-reflow-teal hover:bg-slate-100"
            >
              Reset ({data.countries.length} countries)
            </button>
          </div>
        </div>
      </section>

      {/* Spend vs Capacity Frontier */}
      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-reflow-teal">
              Spend vs. capacity efficiency frontier ({year}{quarter ? ` Q${quarter}` : ""})
            </h2>
            <p className="text-[11px] text-slate-500">
              X: health spend / cap (USD) · Y: elective wait (weeks) · Money alone doesn’t buy capacity (r = {data.spend_wait_r})
            </p>
          </div>
          <SourceBadge layer="L1" />
        </div>
        <div className="h-64 w-full sm:h-72">
          <ResponsiveContainer>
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
                    <div className="rounded-md border border-slate-200 bg-white p-2.5 text-xs shadow-sm">
                      <p className="font-semibold text-reflow-teal-deep">
                        {pt.name} ({pt.iso3})
                      </p>
                      <p className="text-slate-600">Spend: ${pt.x_spend.toLocaleString()}</p>
                      <p className="text-slate-600">Wait: {pt.y_wait}w</p>
                      <p className="text-slate-600">ED 4-hr: {pt.ed_4hr}%</p>
                    </div>
                  );
                }}
              />
              <Scatter data={data.frontier} fill="#004058" name="Countries" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Pandemic Shock & Recovery Tracker (2019 vs 2021 vs 2024) */}
      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-reflow-teal">
              Pandemic shock &amp; recovery tracker (2019 · 2021 · 2024)
            </h2>
            <p className="text-[11px] text-slate-500">
              UK divergence cliff vs. Germany recovery across elective wait, ED 4-hr compliance, and burnout
            </p>
          </div>
          <SourceBadge layer="L1" />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-56 w-full">
            <ResponsiveContainer>
              <BarChart data={data.shock_comparison} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis width={36} unit="w" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="uk_wait" name="UK Wait (w)" fill="#9e2f36" radius={[4, 4, 0, 0]} />
                <Bar dataKey="deu_wait" name="Germany Wait (w)" fill="#0f8a7a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-mist uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Year</th>
                  <th className="px-3 py-2">UK Wait / ED / Burnout</th>
                  <th className="px-3 py-2">Germany Wait / ED / Burnout</th>
                </tr>
              </thead>
              <tbody>
                {data.shock_comparison.map((row) => (
                  <tr key={row.year} className="border-t border-slate-100">
                    <td className="px-3 py-2.5 font-semibold text-reflow-teal-deep">{row.year}</td>
                    <td className="metric-num px-3 py-2.5 text-health-red">
                      {row.uk_wait ?? "—"}w · {row.uk_ed_4hr ?? "—"}% · {row.uk_burnout ?? "—"}
                    </td>
                    <td className="metric-num px-3 py-2.5 text-eco-teal">
                      {row.deu_wait ?? "—"}w · {row.deu_ed_4hr ?? "—"}% · {row.deu_burnout ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Workforce Pressure & International Talent */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-reflow-teal">
                Workforce pressure: vacancy → burnout
              </h2>
              <p className="text-[11px] text-slate-500">
                Correlation across causal Q4-filled observations:{" "}
                <span className="metric-num text-reflow-teal">r = {data.vacancy_burnout_r}</span>
              </p>
            </div>
            <SourceBadge layer="L1" />
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer>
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
                      <div className="rounded-md border border-slate-200 bg-white p-2 text-xs shadow-sm">
                        <p className="font-semibold text-reflow-teal-deep">{pt.name}</p>
                        <p className="text-slate-600">Vacancy: {pt.vacancy}%</p>
                        <p className="text-slate-600">Burnout: {pt.burnout}</p>
                        <p className="text-slate-600">Intl recruit: {pt.international_recruit_pct}%</p>
                      </div>
                    );
                  }}
                />
                <Scatter data={data.workforce_talent} fill="#0f8a7a" name="Workforce" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-reflow-teal">
                  International talent stabilizer (top countries)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Share of clinical workforce recruited internationally (`international_recruit_pct`)
                </p>
              </div>
              <SourceBadge layer="L1" />
            </div>
            <div className="space-y-2">
              {topTalent.map((row) => (
                <div key={row.iso3} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <Link
                      href={`/app/country/${row.iso3}`}
                      className="font-medium text-reflow-teal-deep hover:underline"
                    >
                      {row.name} ({row.iso3})
                    </Link>
                    <span className="metric-num text-reflow-teal">
                      {row.international_recruit_pct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-eco-teal"
                      style={{
                        width: `${Math.min(100, Number(row.international_recruit_pct || 0) * 2)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-md border border-eco-teal/25 bg-eco-teal/5 p-3">
            <div className="flex items-center gap-2">
              <SourceBadge layer="L2" />
              <span className="text-xs font-semibold text-reflow-teal-deep">
                WHO ~{data.who_2030_shortfall.millions}M shortfall by {data.who_2030_shortfall.year}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-600">{data.who_2030_shortfall.note}</p>
          </div>
        </div>
      </section>

      {/* Interpretable ML Forecaster Panel (R², MAE, Feature Importances) */}
      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-reflow-teal">
              Interpretable 2-quarter ML forecaster (Ridge regression, train ≤2022 · test ≥2023)
            </h2>
            <p className="text-[11px] text-slate-500">
              Chronological out-of-sample evaluation on causal Q4-filled regional panels
            </p>
          </div>
          <SourceBadge layer="L1" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {[data.ml_models.elective_wait_t2, data.ml_models.ed_4hr_t2].map((model) => (
            <div key={model.target} className="rounded-md border border-slate-200 bg-mist/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-reflow-teal-deep">{model.name}</p>
                  <p className="text-[11px] text-slate-500">
                    Target: <code>{model.target}</code> ({model.horizon}) · n_train={model.n_train}, n_test={model.n_test}
                  </p>
                </div>
                <div className="flex gap-2">
                  <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-xs font-semibold text-reflow-teal">
                    R² {model.r2}
                  </span>
                  <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-xs font-semibold text-eco-teal">
                    MAE {model.mae}
                  </span>
                </div>
              </div>
              <div className="mt-3 space-y-2">
                {model.features.map((f) => (
                  <div key={f.feature} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="font-medium text-slate-700">{f.label}</span>
                      <span className="metric-num text-slate-600">
                        {f.importance_pct}% (w={f.weight > 0 ? `+${f.weight}` : f.weight})
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-reflow-teal"
                        style={{ width: `${Math.min(100, f.importance_pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5 Data Traps */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-reflow-teal">5 mandatory data traps</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {data.traps.map((t) => (
            <div
              key={t.id}
              className={`rounded-lg border p-4 ${
                t.id === 1 ? "border-health-red/40 bg-health-red/5" : "border-slate-200 bg-white"
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Trap {t.id}
              </p>
              <h3 className="mt-1 text-sm font-semibold text-reflow-teal-deep">{t.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{t.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Country Directory */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-reflow-teal">Open a country</h2>
        <div className="flex flex-wrap gap-2">
          {data.countries.map((c) => (
            <Link
              key={c.iso3}
              href={`/app/country/${c.iso3}`}
              className="inline-flex min-h-[36px] items-center rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-reflow-teal hover:bg-mist"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
