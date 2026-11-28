"use client";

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
import { DataLegend, GhostButton, ListRow, Metric, PageHero } from "@/components/ui";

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
    <div className="space-y-16">
      <PageHero
        title="Global overview"
        description="Pandemic shock, spend-vs-capacity frontier, workforce pressure, ML forecast metrics, and the five data traps."
      />

      <section className="border-t border-[var(--hairline)] pt-10">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          <label className="block">
            <span className="section-label">Year</span>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--hairline)] bg-white px-3 py-2 text-[15px] font-medium text-reflow-teal-deep"
            >
              {data.years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="section-label">Quarter</span>
            <select
              value={quarter}
              onChange={(e) => setQuarter(e.target.value)}
              className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--hairline)] bg-white px-3 py-2 text-[15px] font-medium text-reflow-teal-deep"
            >
              <option value="">All quarters</option>
              {data.quarters.map((q) => (
                <option key={q} value={String(q)}>
                  Q{q}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="section-label">Income group</span>
            <select
              value={incomeGroup}
              onChange={(e) => setIncomeGroup(e.target.value)}
              className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--hairline)] bg-white px-3 py-2 text-[15px] font-medium text-reflow-teal-deep"
            >
              <option value="">All income groups</option>
              {data.incomeGroups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="section-label">Health system type</span>
            <select
              value={healthcareModel}
              onChange={(e) => setHealthcareModel(e.target.value)}
              className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--hairline)] bg-white px-3 py-2 text-[15px] font-medium text-reflow-teal-deep"
            >
              <option value="">All system types</option>
              {data.healthcareModels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <GhostButton
              type="button"
              onClick={() => {
                setYear(2024);
                setQuarter("");
                setIncomeGroup("");
                setHealthcareModel("");
              }}
              className="!min-h-[44px] w-full"
            >
              Reset ({data.countries.length} countries)
            </GhostButton>
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--hairline)] pt-14">
        <p className="section-label">Efficiency frontier</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
          Spend vs. capacity ({year}
          {quarter ? ` Q${quarter}` : ""})
        </h2>
        <p className="mt-2 max-w-2xl text-[17px] text-slate-500">
          Health spend per capita (USD) vs. elective wait (weeks). Money alone doesn’t buy capacity (r ={" "}
          {data.spend_wait_r}).
        </p>
        <div className="h-64 w-full min-w-0 sm:h-72">
          {data.frontier.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <ScatterChart margin={{ top: 8, right: 16, bottom: 22, left: 0 }}>
                <CartesianGrid stroke="#f1f5f9" vertical={false} />
                <XAxis
                  type="number"
                  dataKey="x_spend"
                  name="Spend"
                  unit="$"
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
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
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload as FrontierPoint;
                    return (
                      <div className="rounded-xl border border-[var(--hairline)] bg-white p-3 text-xs shadow-sm">
                        <p className="font-semibold text-reflow-teal-deep">
                          {pt.name} ({pt.iso3})
                        </p>
                        <p className="text-slate-600">Spend: ${pt.x_spend.toLocaleString()}</p>
                        <p className="text-slate-600">Wait: {pt.y_wait}w</p>
                        {pt.ed_4hr != null && (
                          <p className="text-slate-600">ED 4-hr: {pt.ed_4hr}%</p>
                        )}
                      </div>
                    );
                  }}
                />
                <Scatter data={data.frontier} fill="#004058" name="Countries" isAnimationActive={false} />
              </ScatterChart>
            </ResponsiveContainer>
          ) : (
            <p className="flex h-full items-center justify-center text-[17px] text-slate-500">
              No frontier points for this filter.
            </p>
          )}
        </div>
        <DataLegend className="mt-8" />
      </section>

      <section className="border-t border-[var(--hairline)] pt-14">
        <p className="section-label">Pandemic shock</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
          Recovery tracker (2019 · 2021 · 2024)
        </h2>
        <p className="mt-2 max-w-2xl text-[17px] text-slate-500">
          UK divergence cliff vs. Germany recovery across elective wait, ED 4-hour compliance, and burnout.
        </p>
        <div className="mt-8 grid gap-10 lg:grid-cols-2">
          <div className="h-56 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={data.shockComparison} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
                <CartesianGrid stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis width={36} unit="w" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="uk_wait" name="UK Wait (w)" fill="#9e2f36" radius={[4, 4, 0, 0]} />
                <Bar dataKey="deu_wait" name="Germany Wait (w)" fill="#0f8a7a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
            {data.shockComparison.map((row) => (
              <ListRow
                key={String(row.year)}
                title={String(row.year)}
                showChevron={false}
                description={`UK: ${row.uk_wait ?? "—"}w wait · ${row.uk_ed_4hr ?? "—"}% ED · ${row.uk_burnout ?? "—"} burnout`}
                meta={
                  <span className="metric-num text-sm text-eco-teal">
                    DE: {row.deu_wait ?? "—"}w · {row.deu_ed_4hr ?? "—"}% · {row.deu_burnout ?? "—"}
                  </span>
                }
              />
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--hairline)] pt-14">
        <p className="section-label">Workforce pressure</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
          Vacancy and burnout
        </h2>
        <p className="mt-2 text-[17px] text-slate-500">
          Correlation across causal Q4-filled observations: r = {data.vacancy_burnout_r}
        </p>
        <div className="mt-8 h-56 w-full min-w-0 lg:h-64">
          {data.workforce.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <ScatterChart margin={{ top: 8, right: 12, bottom: 20, left: 0 }}>
                <CartesianGrid stroke="#f1f5f9" vertical={false} />
                <XAxis
                  type="number"
                  dataKey="vacancy"
                  name="Vacancy"
                  unit="%"
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  label={{ value: "Vacancy rate (%)", position: "insideBottom", offset: -10, fontSize: 11 }}
                />
                <YAxis
                  type="number"
                  dataKey="burnout"
                  name="Burnout"
                  width={36}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  domain={["auto", "auto"]}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload as WorkforceRow;
                    return (
                      <div className="rounded-xl border border-[var(--hairline)] bg-white p-3 text-xs shadow-sm">
                        <p className="font-semibold text-reflow-teal-deep">{pt.name}</p>
                        <p className="text-slate-600">Vacancy: {pt.vacancy}%</p>
                        <p className="text-slate-600">Burnout: {pt.burnout}</p>
                        <p className="text-slate-600">Intl recruit: {pt.international_recruit_pct}%</p>
                      </div>
                    );
                  }}
                />
                <Scatter data={data.workforce} fill="#004058" name="Workforce" isAnimationActive={false} />
              </ScatterChart>
            </ResponsiveContainer>
          ) : (
            <p className="flex h-full items-center justify-center text-[17px] text-slate-500">
              Workforce points unavailable for this filter.
            </p>
          )}
        </div>
      </section>

      <section className="border-t border-[var(--hairline)] pt-14">
        <p className="section-label">International talent</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
          Top countries by international recruit share
        </h2>
        <div className="mt-8 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
          {topTalent.map((row) => (
            <ListRow
              key={row.iso3}
              href={`/app/country/${row.iso3}`}
              title={`${row.name} (${row.iso3})`}
              meta={
                <span className="metric-num text-sm text-reflow-teal-deep">
                  {row.international_recruit_pct ?? "—"}%
                </span>
              }
            />
          ))}
          {topTalent.length === 0 && (
            <p className="py-8 text-center text-[17px] text-slate-500">
              No international-recruit rows in this response.
            </p>
          )}
        </div>
        <div className="mt-10 border-t border-[var(--hairline)] pt-8">
          <Metric
            label={`WHO shortfall by ${data.who.year}`}
            value={`~${data.who.millions}M workers`}
            hint={data.who.note}
            size="sm"
          />
        </div>
      </section>

      <section className="border-t border-[var(--hairline)] pt-14">
        <p className="section-label">ML forecaster</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
          Ridge regression (train ≤2022 · test ≥2023)
        </h2>
        <p className="mt-2 text-[17px] text-slate-500">
          Chronological out-of-sample evaluation on causal Q4-filled regional panels.
        </p>
        {mlModels.length > 0 ? (
          <div className="mt-10 space-y-14">
            {mlModels.map((model) => (
              <div key={model.target} className="border-t border-[var(--hairline)] pt-10 first:border-t-0 first:pt-0">
                <h3 className="text-[17px] font-semibold text-reflow-teal-deep">{model.name}</h3>
                <p className="mt-1 text-[15px] text-slate-500">
                  Target <code className="text-sm">{model.target}</code> ({model.horizon}) · n_train=
                  {model.n_train}, n_test={model.n_test}
                </p>
                <div className="mt-6 flex flex-wrap gap-10">
                  <Metric label="R²" value={model.r2} size="sm" />
                  <Metric label="MAE" value={model.mae} size="sm" tone="eco" />
                </div>
                <div className="mt-6 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
                  {model.features.map((f) => (
                    <ListRow
                      key={f.feature}
                      title={f.label}
                      showChevron={false}
                      meta={
                        <span className="metric-num text-sm text-slate-500">
                          {f.importance_pct}% (w={f.weight > 0 ? `+${f.weight}` : f.weight})
                        </span>
                      }
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-6 text-[17px] text-slate-500">
            ML metrics are not in this API response yet. Redeploy the FastAPI backend with the latest
            build_overview (ridge models) to populate this section.
          </p>
        )}
        <DataLegend className="mt-10" />
      </section>

      <section className="border-t border-[var(--hairline)] pt-14">
        <p className="section-label">Data traps</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
          Five mandatory traps
        </h2>
        <div className="mt-8 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
          {data.traps.map((t) => (
            <ListRow
              key={t.id}
              title={t.title}
              description={t.detail}
              showChevron={false}
              meta={<span className="text-sm text-slate-400">Trap {t.id}</span>}
            />
          ))}
          {data.traps.length === 0 && (
            <p className="py-8 text-center text-[17px] text-slate-500">Trap details unavailable from API.</p>
          )}
        </div>
      </section>

      <section className="border-t border-[var(--hairline)] pt-14">
        <p className="section-label">Countries</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
          Open a country
        </h2>
        <div className="mt-8 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
          {data.countries.map((c) => (
            <ListRow key={c.iso3} href={`/app/country/${c.iso3}`} title={c.name} meta={<span className="text-sm text-slate-400">{c.iso3}</span>} />
          ))}
        </div>
      </section>
    </div>
  );
}
