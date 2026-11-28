"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { ArrowRight, Globe2, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { SourceBadge } from "@/components/SourceBadge";

type FrontierPoint = {
  iso3: string;
  name: string;
  x_spend: number;
  y_wait: number;
  income_group?: string;
};

type ShockRow = {
  year: number | string;
  uk_wait: number | null;
  deu_wait: number | null;
};

type OverviewLite = {
  countries?: {
    iso3: string;
    name: string;
    income_group?: string;
    spend?: number;
    wait_weeks?: number;
  }[];
  frontier?: FrontierPoint[];
  spend_wait_r?: number;
  shock_comparison?: ShockRow[];
  uk_rtt_2026?: RttChip;
};

type RttChip = {
  pathways_m?: number;
  median_weeks?: number;
  pct_within_18w?: number;
  label?: string;
};

function toFinite(n: unknown): number | null {
  const v = typeof n === "number" ? n : Number(n);
  return Number.isFinite(v) ? v : null;
}

export function ExplorerPreview() {
  const [data, setData] = useState<OverviewLite | null>(null);
  const [loading, setLoading] = useState(true);
  const [income, setIncome] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .overview({ lite: true })
      .then((raw) => {
        if (!active) return;
        setData(raw as OverviewLite);
        setError(null);
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Overview unavailable");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const incomeGroups = useMemo(() => {
    const set = new Set<string>();
    for (const p of data?.frontier || []) {
      if (p.income_group) set.add(p.income_group);
    }
    for (const c of data?.countries || []) {
      if (c.income_group) set.add(c.income_group);
    }
    return Array.from(set).sort();
  }, [data]);

  const points = useMemo(() => {
    const incomeByIso = new Map(
      (data?.countries || [])
        .filter((c) => c.iso3 && c.income_group)
        .map((c) => [c.iso3, c.income_group as string]),
    );

    const fromFrontier: FrontierPoint[] = [];
    for (const p of data?.frontier || []) {
      const x = toFinite(p.x_spend);
      const y = toFinite(p.y_wait);
      if (x === null || y === null || !p.iso3) continue;
      fromFrontier.push({
        iso3: p.iso3,
        name: p.name,
        x_spend: x,
        y_wait: y,
        income_group: p.income_group || incomeByIso.get(p.iso3),
      });
    }

    const fromCountries: FrontierPoint[] = [];
    for (const c of data?.countries || []) {
      const x = toFinite(c.spend);
      const y = toFinite(c.wait_weeks);
      if (!c.iso3 || x === null || y === null) continue;
      fromCountries.push({
        iso3: c.iso3,
        name: c.name,
        x_spend: x,
        y_wait: y,
        income_group: c.income_group,
      });
    }

    const base = fromFrontier.length > 0 ? fromFrontier : fromCountries;
    if (!income) return base.slice(0, 32);
    return base.filter((p) => p.income_group === income);
  }, [data, income]);

  const rtt = data?.uk_rtt_2026 || null;
  const shock = data?.shock_comparison || [];
  const uk2019 = shock.find((r) => Number(r.year) === 2019)?.uk_wait;
  const uk2024 = shock.find((r) => Number(r.year) === 2024)?.uk_wait;
  const deu2024 = shock.find((r) => Number(r.year) === 2024)?.deu_wait;

  return (
    <section id="explorer" className="scroll-mt-24 border-t border-slate-100 bg-mist/30 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-eco-teal">
              <Globe2 className="h-3.5 w-3.5" />
              32-Country Recovery &amp; Efficiency Explorer
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-reflow-teal-deep sm:text-3xl">
              Spending vs elective wait — and the UK divergence cliff
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Interactive preview of the global frontier. Open the full command-center overview for
              year/quarter filters, workforce traps, and ML forecast metrics.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <SourceBadge layer="L1" />
            <SourceBadge layer="L2" />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold text-slate-500" htmlFor="explorer-income">
            Income group
          </label>
          <select
            id="explorer-income"
            value={income}
            onChange={(e) => setIncome(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-reflow-teal-deep"
          >
            <option value="">All ({data?.countries?.length || 32})</option>
            {incomeGroups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          {rtt && (
            <span className="rounded-full border border-reflow-teal/20 bg-white px-3 py-1.5 text-[11px] font-semibold text-reflow-teal">
              UK NHS RTT 2026 · ~{rtt.pathways_m ?? 7.4}M pathways · median {rtt.median_weeks ?? 12.2}w ·{" "}
              {rtt.pct_within_18w ?? 65.8}% ≤18w
            </span>
          )}
        </div>

        {error && <p className="mt-4 text-sm text-health-red">{error}</p>}

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-7">
            <p className="text-xs font-semibold text-slate-500">
              Health spend / cap vs elective wait
              {typeof data?.spend_wait_r === "number" ? ` · r = ${data.spend_wait_r}` : ""}
              {!loading && points.length > 0 ? ` · ${points.length} countries` : ""}
            </p>
            <div className="relative mt-2 h-64 w-full min-w-0 sm:h-72">
              {loading ? (
                <div className="flex h-full items-center justify-center gap-2 text-sm text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading frontier…
                </div>
              ) : points.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={50}>
                  <ScatterChart margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      type="number"
                      dataKey="x_spend"
                      name="Spend"
                      tick={{ fontSize: 11 }}
                      tickFormatter={(v) => `$${Math.round(Number(v) / 1000)}k`}
                    />
                    <YAxis
                      type="number"
                      dataKey="y_wait"
                      name="Wait"
                      tick={{ fontSize: 11 }}
                      unit="w"
                    />
                    <ZAxis range={[60, 60]} />
                    <Tooltip
                      cursor={{ strokeDasharray: "3 3" }}
                      content={({ payload }) => {
                        const pt = payload?.[0]?.payload as FrontierPoint | undefined;
                        if (!pt) return null;
                        return (
                          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
                            <p className="font-bold text-reflow-teal-deep">
                              {pt.name} ({pt.iso3})
                            </p>
                            <p>Spend: ${pt.x_spend.toLocaleString()}</p>
                            <p>Wait: {pt.y_wait}w</p>
                          </div>
                        );
                      }}
                    />
                    <Scatter data={points} fill="#0F766E" fillOpacity={0.8} isAnimationActive={false} />
                  </ScatterChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-sm text-slate-500">
                  <p>No countries in this income group.</p>
                  <button
                    type="button"
                    onClick={() => setIncome("")}
                    className="text-xs font-bold text-reflow-teal hover:underline"
                  >
                    Show all countries
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                UK 2018–2024 divergence
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Synthetic L1 elective wait:{" "}
                <strong className="text-reflow-teal-deep">
                  {uk2019 != null ? `${uk2019}w (2019)` : "2019"} →{" "}
                  {uk2024 != null ? `${uk2024}w (2024)` : "2024"}
                </strong>
                {deu2024 != null ? ` · Germany recovered to ${deu2024}w` : ""}.
              </p>
              <p className="mt-3 text-sm text-slate-600">
                Beside that cliff, the L2 NHS England RTT Sep 2026 strip keeps 2025–2026 pressure
                visible without blending unlabeled totals.
              </p>
            </div>
            <Link
              href="/app/overview"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-reflow-teal px-4 py-3 text-sm font-bold text-white hover:bg-reflow-teal-deep sm:w-auto"
            >
              Open full 32-country overview
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
