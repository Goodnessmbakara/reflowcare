"use client";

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
import {
  DataLegend,
  GhostButton,
  ListRow,
  PageHero,
  PrimaryButton,
  SegmentedControl,
} from "@/components/ui";

type TrendMetric = "elective_wait_weeks" | "ed_4hr_pct" | "burnout_index";

const TREND_OPTIONS: { value: TrendMetric; label: string }[] = [
  { value: "elective_wait_weeks", label: "Elective wait" },
  { value: "ed_4hr_pct", label: "ED 4-hour" },
  { value: "burnout_index", label: "Burnout index" },
];

const TREND_COLORS: Record<TrendMetric, string> = {
  elective_wait_weeks: "#004058",
  ed_4hr_pct: "#0f8a7a",
  burnout_index: "#9e2f36",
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

  const lineColor = TREND_COLORS[metric];
  const activeLabel = TREND_OPTIONS.find((o) => o.value === metric)?.label ?? metric;

  return (
    <div className="space-y-16">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <PageHero
          title={data.country.name}
          description={`Elective wait ${data.country.wait_weeks} weeks · Burnout ${data.country.burnout} · International recruit ${data.international_recruit_pct}%`}
          className="flex-1"
        />
        <div className="flex flex-wrap gap-3">
          <PrimaryButton href={`/app/simulate?iso3=${data.country.iso3}`}>Simulate</PrimaryButton>
          <GhostButton href={`/app/supply?iso3=${data.country.iso3}`}>Supply</GhostButton>
        </div>
      </div>

      {data.uk_rtt_2026 && (
        <div className="border-t border-[var(--hairline)] pt-10">
          <p className="section-label">L2 context</p>
          <p className="mt-2 text-[17px] font-semibold text-reflow-teal-deep">{data.uk_rtt_2026.label}</p>
          <p className="mt-2 max-w-2xl text-[17px] leading-relaxed text-slate-500">
            ~{data.uk_rtt_2026.pathways_m}M pathways · median{" "}
            <span className="metric-num text-reflow-teal-deep">{data.uk_rtt_2026.median_weeks}w</span> ·{" "}
            {data.uk_rtt_2026.pct_within_18w}% within 18 weeks — shown beside synthetic 2024 cliff, not blended.
          </p>
        </div>
      )}

      <section className="border-t border-[var(--hairline)] pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="section-label">16-quarter trend</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
              {activeLabel}
            </h2>
          </div>
          <SegmentedControl
            options={TREND_OPTIONS}
            value={metric}
            onChange={setMetric}
            ariaLabel="Trend metric"
          />
        </div>
        <div className="mt-8 h-56 w-full min-w-0 sm:h-72">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <LineChart data={data.quarters} margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
              <CartesianGrid stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="year_quarter" minTickGap={24} tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis width={36} tick={{ fontSize: 11, fill: "#94a3b8" }} domain={["auto", "auto"]} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey={metric}
                name={activeLabel}
                stroke={lineColor}
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <DataLegend className="mt-8" />
      </section>

      {data.peers && data.peers.length > 0 && (
        <section className="border-t border-[var(--hairline)] pt-14">
          <p className="section-label">Peer benchmark</p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
            Efficiency peers (2024)
          </h2>
          <div className="mt-8 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
            {data.peers.map((p) => (
              <ListRow
                key={p.iso3}
                href={p.iso3 === data.country.iso3 ? undefined : `/app/country/${p.iso3}`}
                title={`${p.name} (${p.iso3})`}
                showChevron={p.iso3 !== data.country.iso3}
                description={`Spend $${p.spend.toLocaleString()} per cap · Wait ${p.wait_weeks}w · ED 4-hr ${p.ed_4hr}% · Intl recruit ${p.international_recruit_pct ?? "—"}%`}
                className={p.iso3 === data.country.iso3 ? "bg-mist/40" : ""}
              />
            ))}
          </div>
        </section>
      )}

      <section className="border-t border-[var(--hairline)] pt-14">
        <p className="section-label">Regional systems</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
          Wait and burnout by region
        </h2>
        <div className="mt-8 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
          {data.regions.map((r) => (
            <ListRow
              key={r.system_code}
              title={r.name}
              showChevron={false}
              meta={
                <span className="metric-num text-sm text-slate-500">
                  {r.elective_wait_weeks}w wait · burnout {r.burnout_index}
                </span>
              }
              description={r.system_code}
            />
          ))}
        </div>
      </section>
    </div>
  );
}