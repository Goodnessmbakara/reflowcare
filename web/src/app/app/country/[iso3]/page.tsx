"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/api";
import { SourceBadge } from "@/components/SourceBadge";

type Detail = {
  country: { iso3: string; name: string; wait_weeks: number; burnout: number };
  regions: { system_code: string; name: string; elective_wait_weeks: number; burnout_index: number }[];
  quarters: { year_quarter: string; elective_wait_weeks: number }[];
  international_recruit_pct: number;
  uk_rtt_2026?: { label: string; pathways_m: number; median_weeks: number; pct_within_18w: number };
};

export default function CountryPage() {
  const { iso3 } = useParams<{ iso3: string }>();
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!iso3) return;
    api
      .country(iso3)
      .then((d) => setData(d as unknown as Detail))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
  }, [iso3]);

  if (error) return <p className="text-sm text-health-red">{error}</p>;
  if (!data) return <p className="text-sm text-slate-500">Loading country…</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-reflow-teal-deep">{data.country.name}</h1>
          <p className="text-sm text-slate-500">
            Wait {data.country.wait_weeks}w · Burnout {data.country.burnout} · Intl recruit{" "}
            {data.international_recruit_pct}%
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/app/simulate?iso3=${data.country.iso3}`}
            className="inline-flex min-h-[40px] items-center rounded-lg bg-reflow-teal px-3.5 py-2 text-xs font-bold text-white"
          >
            Simulate
          </Link>
          <Link
            href={`/app/supply?iso3=${data.country.iso3}`}
            className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-reflow-teal"
          >
            Supply
          </Link>
        </div>
      </div>

      {data.uk_rtt_2026 && (
        <div className="rounded-lg border border-eco-teal/30 bg-eco-teal/5 p-4">
          <div className="flex items-center gap-2">
            <SourceBadge layer="L2" />
            <p className="text-sm font-bold text-reflow-teal">{data.uk_rtt_2026.label}</p>
          </div>
          <p className="mt-2 text-sm text-slate-700">
            ~{data.uk_rtt_2026.pathways_m}M pathways · median{" "}
            <span className="metric-num">{data.uk_rtt_2026.median_weeks}w</span> ·{" "}
            {data.uk_rtt_2026.pct_within_18w}% ≤18 weeks — shown beside synthetic 2024 cliff, not blended.
          </p>
        </div>
      )}

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="mb-2 flex items-center gap-2">
          <h2 className="text-sm font-bold text-reflow-teal">Recent wait trend</h2>
          <SourceBadge layer="L1" />
        </div>
        <div className="h-56">
          <ResponsiveContainer>
            <LineChart data={data.quarters} margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
              <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
              <XAxis dataKey="year_quarter" minTickGap={24} tick={{ fontSize: 10 }} />
              <YAxis width={34} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Line type="monotone" dataKey="elective_wait_weeks" stroke="#004058" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-bold text-reflow-teal">Regions</h2>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-mist text-xs uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">System</th>
                <th className="whitespace-nowrap px-3 py-2">Wait (w)</th>
                <th className="whitespace-nowrap px-3 py-2">Burnout</th>
              </tr>
            </thead>
            <tbody>
              {data.regions.map((r) => (
                <tr key={r.system_code} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium">{r.name}</td>
                  <td className="metric-num whitespace-nowrap px-3 py-2">{r.elective_wait_weeks}</td>
                  <td className="metric-num whitespace-nowrap px-3 py-2">{r.burnout_index}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
