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

type TrendMetric = "elective_wait_weeks" | "ed_4hr_pct" | "burnout_index";

const TREND_LABELS: Record<TrendMetric, { label: string; color: string }> = {
  elective_wait_weeks: { label: "Elective Wait (w)", color: "#004058" },
  ed_4hr_pct: { label: "ED 4-Hr (%)", color: "#0f8a7a" },
  burnout_index: { label: "Burnout Index", color: "#9e2f36" },
};

type PeerRow = {
  iso3: string;
  name: string;
  spend: number;
  wait_weeks: number;
  ed_4hr: number;
  international_recruit_pct: number | null;
};

type Detail = {
  country: { iso3: string; name: string; wait_weeks: number; burnout: number };
  regions: { system_code: string; name: string; elective_wait_weeks: number; burnout_index: number }[];
  quarters: {
    year_quarter: string;
    elective_wait_weeks: number;
    ed_4hr_pct: number;
    burnout_index: number | null;
  }[];
  peers?: PeerRow[];
  international_recruit_pct: number;
  uk_rtt_2026?: { label: string; pathways_m: number; median_weeks: number; pct_within_18w: number };
};

export default function CountryPage() {
  const { iso3 } = useParams<{ iso3: string }>();
  const [data, setData] = useState<Detail | null>(null);
  const [metric, setMetric] = useState<TrendMetric>("elective_wait_weeks");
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

  const activeTrend = TREND_LABELS[metric];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="eyebrow text-eco-teal">Country Telemetry · {data.country.iso3}</p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal-deep sm:text-3xl">
            {data.country.name}
          </h1>
          <p className="mt-2 font-mono text-xs text-slate-600 tabular-nums">
            Wait {data.country.wait_weeks}w · Burnout {data.country.burnout} · Intl recruit{" "}
            {data.international_recruit_pct}%
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/app/simulate?iso3=${data.country.iso3}`}
            className="inline-flex min-h-[40px] items-center bg-reflow-teal px-4 py-2 text-[13px] font-semibold text-white hover:bg-reflow-teal-deep"
          >
            Simulate
          </Link>
          <Link
            href={`/app/supply?iso3=${data.country.iso3}`}
            className="inline-flex min-h-[40px] items-center border border-slate-200 bg-white px-4 py-2 text-[13px] font-semibold text-reflow-teal hover:bg-mist"
          >
            Supply
          </Link>
        </div>
      </div>

      {data.uk_rtt_2026 && (
        <div className="border border-eco-teal/30 bg-eco-teal/5 p-5">
          <div className="flex items-center gap-2">
            <SourceBadge layer="L2" />
            <p className="font-display text-sm font-bold text-reflow-teal">
              {data.uk_rtt_2026.label}
            </p>
          </div>
          <p className="mt-2 text-[15px] text-slate-700">
            <span className="font-mono font-semibold tabular-nums">
              ~{data.uk_rtt_2026.pathways_m}M
            </span>{" "}
            pathways · median{" "}
            <span className="metric-num">{data.uk_rtt_2026.median_weeks}w</span> ·{" "}
            <span className="font-mono font-semibold tabular-nums">
              {data.uk_rtt_2026.pct_within_18w}%
            </span>{" "}
            ≤18 weeks — shown beside synthetic 2024 cliff, not blended.
          </p>
        </div>
      )}

      <section className="border border-slate-200 bg-white p-5 lg:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal">
              16-quarter trend
            </h2>
            <SourceBadge layer="L1" />
          </div>
          <div className="inline-flex border border-slate-200 bg-mist p-0.5">
            {(Object.keys(TREND_LABELS) as TrendMetric[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setMetric(k)}
                className={`px-3 py-1 text-xs font-semibold transition-colors ${
                  metric === k
                    ? "bg-white text-reflow-teal-deep shadow-xs"
                    : "text-slate-500 hover:text-reflow-teal"
                }`}
              >
                {TREND_LABELS[k].label}
              </button>
            ))}
          </div>
        </div>
        <div className="h-64">
          <ResponsiveContainer>
            <LineChart data={data.quarters} margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
              <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
              <XAxis dataKey="year_quarter" minTickGap={24} tick={{ fontSize: 10 }} />
              <YAxis width={36} tick={{ fontSize: 10 }} domain={["auto", "auto"]} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey={metric}
                name={activeTrend.label}
                stroke={activeTrend.color}
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {data.peers && data.peers.length > 0 && (
          <section className="lg:col-span-7">
            <div className="mb-2.5 flex items-center gap-2">
              <h2 className="font-display text-lg font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal">
                Peer efficiency benchmark (2024)
              </h2>
              <SourceBadge layer="L1" />
            </div>
            <div className="overflow-x-auto border border-slate-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-mist font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Country</th>
                    <th className="px-4 py-2.5">Spend / cap</th>
                    <th className="px-4 py-2.5">Wait (w)</th>
                    <th className="px-4 py-2.5">ED 4-hr</th>
                    <th className="px-4 py-2.5">Intl recruit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.peers.map((p) => (
                    <tr
                      key={p.iso3}
                      className={p.iso3 === data.country.iso3 ? "bg-mist/60" : ""}
                    >
                      <td className="px-4 py-2.5 font-medium text-reflow-teal-deep">
                        <Link href={`/app/country/${p.iso3}`} className="hover:underline">
                          {p.name} <span className="font-mono text-slate-400">({p.iso3})</span>
                        </Link>
                      </td>
                      <td className="metric-num px-4 py-2.5">${p.spend.toLocaleString()}</td>
                      <td className="metric-num px-4 py-2.5">{p.wait_weeks}w</td>
                      <td className="metric-num px-4 py-2.5">{p.ed_4hr}%</td>
                      <td className="metric-num px-4 py-2.5">
                        {p.international_recruit_pct ?? "—"}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section className={data.peers && data.peers.length > 0 ? "lg:col-span-5" : "lg:col-span-12"}>
          <h2 className="mb-2.5 font-display text-lg font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal">
            Regions ({data.regions.length})
          </h2>
          <div className="overflow-x-auto border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-mist font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">System</th>
                  <th className="whitespace-nowrap px-4 py-2.5">Wait (w)</th>
                  <th className="whitespace-nowrap px-4 py-2.5">Burnout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.regions.map((r) => (
                  <tr key={r.system_code}>
                    <td className="px-4 py-2.5 font-medium">
                      {r.name}{" "}
                      <span className="font-mono text-slate-400">({r.system_code})</span>
                    </td>
                    <td className="metric-num whitespace-nowrap px-4 py-2.5">
                      {r.elective_wait_weeks}w
                    </td>
                    <td className="metric-num whitespace-nowrap px-4 py-2.5">
                      {r.burnout_index}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
