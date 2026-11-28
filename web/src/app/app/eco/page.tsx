"use client";

import Link from "next/link";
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
import { SourceBadge } from "@/components/SourceBadge";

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="eyebrow text-eco-teal">SDG 12 · Green Care Accounting</p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal-deep sm:text-3xl">
            Environmental ledger
          </h1>
          <p className="mt-2 text-[15px] leading-[1.55] text-slate-600">
            SDG 12 Green Care — live bed-days &amp; rescued kits converted via CFO assumptions across
            all 32 countries.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select country for eco ledger"
            value={iso3}
            onChange={(e) => setIso3(e.target.value)}
            className="min-h-[40px] border border-slate-200 bg-white px-3 py-1.5 text-[15px] font-medium text-reflow-teal-deep"
          >
            {countries.map((c) => (
              <option key={c.iso3} value={c.iso3}>
                {c.name} ({c.iso3})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex min-h-[40px] items-center border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-semibold text-reflow-teal hover:bg-mist"
          >
            Edit assumptions
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-health-red">{error}</p>}
      {!data && !error && <p className="text-sm text-slate-500">Calculating SDG 12 ledger…</p>}

      {data && (
        <>
          {/* Flush 12-col split: Score (4 cols) / 2x2 Meter Grid (8 cols) */}
          <div className="grid divide-y divide-slate-200 border border-slate-200 bg-white lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            <div className="flex flex-col items-center justify-center p-6 text-center lg:col-span-4">
              <div className="flex items-center justify-center gap-2">
                <p className="eyebrow text-eco-teal">
                  Green Care score ({data.selected.country_name})
                </p>
                <SourceBadge layer="L1" />
              </div>
              <p className="metric-num mt-3 text-5xl text-reflow-teal">
                {data.selected.grades.green_care}
              </p>
              <p className="mt-1.5 font-mono text-xs text-slate-500">0–100 normalized efficiency</p>
            </div>

            <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 lg:col-span-8">
              <Meter label="Electricity saved" value={`${data.selected.kwh.toLocaleString()} kWh`} />
              <Meter label="Water saved" value={`${data.selected.liters.toLocaleString()} L`} />
              <Meter label="Clinical waste cut" value={`${data.selected.waste_kg} kg`} />
              <Meter label="Carbon cut" value={`${data.selected.co2e_tonnes} t CO₂e`} />
            </div>
          </div>

          <section className="border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
              <h2 className="font-display text-lg font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal">
                32-country aggregate rescue potential ({data.totals.countries} health systems)
              </h2>
              <SourceBadge layer="L2" />
            </div>
            <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 lg:grid-cols-4 lg:divide-y-0">
              <Meter label="Total electricity" value={`${data.totals.total_mwh} MWh`} />
              <Meter label="Total water" value={`${data.totals.total_million_liters} M L`} />
              <Meter label="Waste diverted" value={`${data.totals.total_waste_tonnes} t`} />
              <Meter label="Total carbon cut" value={`${data.totals.total_co2e_tonnes} t CO₂e`} />
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 bg-mist/60 px-5 py-3 text-xs text-slate-600">
              <SourceBadge layer="L2" />
              <span>{data.overflow_assumption.label}</span>
            </div>
          </section>

          <div className="grid divide-y divide-slate-200 border border-slate-200 bg-white lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            <section className="p-5 lg:col-span-6 lg:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal">
                  Top 10 SDG 12 Green Care rankings
                </h2>
                <SourceBadge layer="L1" />
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer>
                  <BarChart
                    data={data.rankings.slice(0, 10)}
                    margin={{ top: 8, right: 12, bottom: 4, left: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="iso3" tick={{ fontSize: 11 }} />
                    <YAxis width={34} domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar
                      dataKey="green_care_score"
                      name="Green Care score"
                      fill="#0f8a7a"
                      radius={[2, 2, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="p-5 lg:col-span-6 lg:p-6">
              <h2 className="mb-4 font-display text-lg font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal">
                All {data.rankings.length} countries — Green Care leaderboard
              </h2>
              <div className="max-h-72 overflow-auto border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 border-b border-slate-200 bg-mist font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Country</th>
                      <th className="px-3 py-2">Score</th>
                      <th className="px-3 py-2">MWh</th>
                      <th className="px-3 py-2">Waste (kg)</th>
                      <th className="px-3 py-2">CO₂e (t)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.rankings.map((r, i) => (
                      <tr key={r.iso3} className="hover:bg-mist/30">
                        <td className="metric-num px-3 py-2 text-slate-400">{i + 1}</td>
                        <td className="px-3 py-2 font-medium">
                          <Link
                            href={`/app/country/${r.iso3}`}
                            className="text-reflow-teal-deep hover:underline"
                          >
                            {r.name} <span className="font-mono text-slate-400">({r.iso3})</span>
                          </Link>
                        </td>
                        <td className="metric-num px-3 py-2 text-eco-teal">{r.green_care_score}</td>
                        <td className="metric-num px-3 py-2">{(r.kwh / 1000).toFixed(1)}</td>
                        <td className="metric-num px-3 py-2">{r.waste_kg}</td>
                        <td className="metric-num px-3 py-2">{r.co2e_tonnes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function Meter({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-5">
      <p className="eyebrow text-slate-500">{label}</p>
      <p className="metric-num mt-1.5 text-xl text-eco-teal">{value}</p>
    </div>
  );
}
