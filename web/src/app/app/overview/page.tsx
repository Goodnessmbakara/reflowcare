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
        <h1 className="text-2xl font-extrabold text-reflow-teal-deep">Global overview</h1>
        <p className="mt-1 text-sm text-slate-500">
          Pandemic shock, spend-vs-capacity frontier, and the five mandatory data traps.
        </p>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-reflow-teal">Spend vs elective wait (2024)</h2>
          <SourceBadge layer="L1" />
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer>
            <ScatterChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                type="number"
                dataKey="x_spend"
                name="Spend"
                unit="$"
                tick={{ fontSize: 11 }}
                label={{ value: "Health spend / cap (USD)", position: "insideBottom", offset: -2, fontSize: 11 }}
              />
              <YAxis
                type="number"
                dataKey="y_wait"
                name="Wait"
                unit="w"
                tick={{ fontSize: 11 }}
                label={{ value: "Elective wait (weeks)", angle: -90, position: "insideLeft", fontSize: 11 }}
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
              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-reflow-teal hover:bg-mist"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
