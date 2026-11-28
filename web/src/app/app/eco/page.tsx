"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/api";
import { useAssumptions } from "@/lib/assumptions-context";
import { DataLegend, GhostButton, ListRow, Metric, PageHero } from "@/components/ui";

type CountryOpt = { iso3: string; name: string };

type EcoLedger = {
  iso3: string;
  selected: {
    country_name: string;
    kwh: number;
    liters: number;
    waste_kg: number;
    co2e_tonnes: number;
    grades: { green_care: number };
  };
  totals: {
    countries: number;
    total_mwh: number;
    total_million_liters: number;
    total_waste_tonnes: number;
    total_co2e_tonnes: number;
  };
  rankings: {
    iso3: string;
    name: string;
    green_care_score: number;
    kwh: number;
    liters: number;
    waste_kg: number;
    co2e_tonnes: number;
    gbp_rescued: number;
  }[];
  overflow_assumption: {
    label: string;
  };
};

export default function EcoPage() {
  const { assumptions, setOpen } = useAssumptions();
  const [countries, setCountries] = useState<CountryOpt[]>([
    { iso3: "GBR", name: "United Kingdom" },
  ]);
  const [iso3, setIso3] = useState("GBR");
  const [data, setData] = useState<EcoLedger | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .countries()
      .then((list) => {
        if (list.length > 0) setCountries(list);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .eco(iso3, assumptions)
      .then((res) => {
        if (active) setData(res as unknown as EcoLedger);
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Failed to load eco ledger");
      });
    return () => {
      active = false;
    };
  }, [iso3, assumptions]);

  return (
    <div className="space-y-16">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <PageHero
          title="Environmental ledger"
          description="SDG 12 Green Care — live bed-days and rescued kits converted via CFO assumptions across all 32 countries."
        />
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select country for eco ledger"
            value={iso3}
            onChange={(e) => setIso3(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[var(--hairline)] bg-white px-3 py-2 text-[15px] font-medium text-reflow-teal-deep"
          >
            {countries.map((c) => (
              <option key={c.iso3} value={c.iso3}>
                {c.name} ({c.iso3})
              </option>
            ))}
          </select>
          <GhostButton type="button" onClick={() => setOpen(true)}>
            Edit assumptions
          </GhostButton>
        </div>
      </div>

      {error && <p className="text-sm text-health-red">{error}</p>}
      {!data && !error && <p className="text-[17px] text-slate-500">Calculating SDG 12 ledger…</p>}

      {data && (
        <>
          <div className="border-t border-[var(--hairline)] pt-14">
            <Metric
              label={`Green Care score (${data.selected.country_name})`}
              value={data.selected.grades.green_care}
              hint="0–100 normalized efficiency"
              size="lg"
            />
            <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
              <Metric
                label="Electricity saved"
                value={`${data.selected.kwh.toLocaleString()} kWh`}
                tone="eco"
                size="sm"
              />
              <Metric
                label="Water saved"
                value={`${data.selected.liters.toLocaleString()} L`}
                tone="eco"
                size="sm"
              />
              <Metric label="Clinical waste cut" value={`${data.selected.waste_kg} kg`} tone="eco" size="sm" />
              <Metric label="Carbon cut" value={`${data.selected.co2e_tonnes} t CO₂e`} tone="eco" size="sm" />
            </div>
          </div>

          <section className="border-t border-[var(--hairline)] pt-14">
            <p className="section-label">Global aggregate</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
              {data.totals.countries} health systems
            </h2>
            <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
              <Metric label="Total electricity" value={`${data.totals.total_mwh} MWh`} tone="eco" size="sm" />
              <Metric label="Total water" value={`${data.totals.total_million_liters} M L`} tone="eco" size="sm" />
              <Metric label="Waste diverted" value={`${data.totals.total_waste_tonnes} t`} tone="eco" size="sm" />
              <Metric
                label="Total carbon cut"
                value={`${data.totals.total_co2e_tonnes} t CO₂e`}
                tone="eco"
                size="sm"
              />
            </div>
            <p className="mt-8 text-[17px] text-slate-500">{data.overflow_assumption.label}</p>
          </section>

          <section className="border-t border-[var(--hairline)] pt-14">
            <p className="section-label">Rankings</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
              Top 10 Green Care scores
            </h2>
            <div className="mt-8 h-56 w-full min-w-0 sm:h-64">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart
                  data={data.rankings.slice(0, 10)}
                  margin={{ top: 8, right: 12, bottom: 4, left: 0 }}
                >
                  <CartesianGrid stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="iso3" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                  <YAxis width={34} domain={[0, 100]} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                  <Tooltip />
                  <Bar dataKey="green_care_score" name="Green Care score" fill="#004058" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <DataLegend className="mt-8" />
          </section>

          <section className="border-t border-[var(--hairline)] pt-14">
            <p className="section-label">Leaderboard</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
              All {data.rankings.length} countries
            </h2>
            <div className="mt-8 max-h-96 divide-y divide-[var(--hairline)] overflow-auto border-y border-[var(--hairline)]">
              {data.rankings.map((r, i) => (
                <ListRow
                  key={r.iso3}
                  href={`/app/country/${r.iso3}`}
                  title={`${i + 1}. ${r.name} (${r.iso3})`}
                  description={`${(r.kwh / 1000).toFixed(1)} MWh · ${r.waste_kg} kg waste · ${r.co2e_tonnes} t CO₂e`}
                  meta={
                    <span className="metric-num text-sm text-eco-teal">{r.green_care_score}</span>
                  }
                />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}