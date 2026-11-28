"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/api";
import { SourceBadge } from "@/components/SourceBadge";

type Overview = {
  countries: { iso3: string; name: string; wait_weeks: number; spend: number; burnout: number }[];
  frontier: { iso3: string; name: string; x_spend: number; y_wait: number }[];
  vacancy_burnout_r: number;
  traps: { id: number; title: string; detail: string }[];
  shock: { uk: Record<string, number>; deu: Record<string, number> };
};

export default function OverviewPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .overview()
      .then((d) => setData(d as unknown as Overview))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, []);

  if (error) return <p className="text-sm text-health-red">{error}</p>;
  if (!data) return <p className="text-sm text-slate-500">Loading overview…</p>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-reflow-teal-deep">Global overview</h1>
        <p className="mt-1 text-sm text-slate-500">
          Pandemic shock, spend-vs-capacity frontier, and the five mandatory data traps.
        </p>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-reflow-teal">Spend vs elective wait (2024)</h2>
            <p className="text-[11px] text-slate-500">X: health spend / cap (USD) · Y: wait (weeks)</p>
          </div>
          <SourceBadge layer="L1" />
        </div>
        <div className="h-64 w-full sm:h-72">
          <ResponsiveContainer>
            <ScatterChart margin={{ top: 8, right: 12, bottom: 20, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                type="number"
                dataKey="x_spend"
                name="Spend"
                unit="$"
                tick={{ fontSize: 11 }}
                label={{ value: "Health spend / cap (USD)", position: "insideBottom", offset: -10, fontSize: 11 }}
              />
              <YAxis
                type="number"
                dataKey="y_wait"
                name="Wait"
                unit="w"
                width={36}
                tick={{ fontSize: 11 }}
              />
              <Tooltip cursor={{ strokeDasharray: "3 3" }} />
              <Scatter data={data.frontier} fill="#004058" name="Countries" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Money alone doesn’t buy capacity — NZ &amp; Finland outperform US spend. Vacancy→burnout{" "}
          <span className="metric-num text-reflow-teal">r = {data.vacancy_burnout_r}</span>.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-bold text-reflow-teal">UK divergence cliff</h2>
          <p className="mt-2 text-xs text-slate-500">Elective wait weeks</p>
          <ul className="mt-2 space-y-1 text-sm">
            {Object.entries(data.shock.uk).map(([y, w]) => (
              <li key={y} className="flex justify-between">
                <span>{y}</span>
                <span className="metric-num text-health-red">{w}w</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-bold text-reflow-teal">Germany recovery</h2>
          <p className="mt-2 text-xs text-slate-500">Elective wait weeks</p>
          <ul className="mt-2 space-y-1 text-sm">
            {Object.entries(data.shock.deu).map(([y, w]) => (
              <li key={y} className="flex justify-between">
                <span>{y}</span>
                <span className="metric-num text-eco-teal">{w}w</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-bold text-reflow-teal">5 data traps</h2>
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
              <h3 className="mt-1 text-sm font-bold text-reflow-teal-deep">{t.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{t.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-bold text-reflow-teal">Open a country</h2>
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
