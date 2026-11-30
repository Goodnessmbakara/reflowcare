"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MetricExplainer, METRIC_TITLES } from "@/components/brand/MetricExplainer";
import { StatusChip } from "@/components/brand/StatusChip";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/brand/PageStates";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { weeks } from "@/lib/format";
import {
  cliffWeeks,
  projectBurnout,
  strainOf,
  type CountryDetail,
  type Region,
  type Strain,
  type Trap,
} from "@/lib/models";
import { dedupePendingTickets } from "@/lib/decisions";
import { useSite } from "@/lib/site-context";
import { cn, prefersReducedMotion } from "@/lib/utils";

const FALLBACK_COUNTRIES = [
  { iso3: "GBR", name: "United Kingdom" },
  { iso3: "CAN", name: "Canada" },
  { iso3: "NZL", name: "New Zealand" },
  { iso3: "USA", name: "United States" },
  { iso3: "IND", name: "India" },
  { iso3: "FIN", name: "Finland" },
];

function RadarScreen() {
  const params = useSearchParams();
  const { site, setIso3, setHospital } = useSite();
  const [countries, setCountries] = useState(FALLBACK_COUNTRIES);
  const [detail, setDetail] = useState<CountryDetail | null>(null);
  const [traps, setTraps] = useState<Trap[]>([]);
  const [moves, setMoves] = useState(0);
  const [kits, setKits] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(site.systemCode);
  const [reduce, setReduce] = useState(false);

  const [iso3, setLocalIso] = useState((params.get("iso3") || site.iso3 || "GBR").toUpperCase());

  useEffect(() => {
    setReduce(prefersReducedMotion());
  }, []);

  useEffect(() => {
    const query = params.get("iso3");
    if (!query) return;
    setLocalIso(query.toUpperCase());
    setIso3(query.toUpperCase());
  }, [params, setIso3]);

  const load = useMemo(() => {
    return async () => {
      setLoading(true);
      try {
        const [country, overview, tickets] = await Promise.all([
          api.country(iso3),
          api.overview({ year: 2024, lite: true }).catch(() => null),
          api.tickets({ iso3 }).catch(() => []),
        ]);
        const next = country as unknown as CountryDetail;
        setDetail(next);
        const trapRows = (overview as { traps?: Trap[] } | null)?.traps;
        setTraps(Array.isArray(trapRows) ? trapRows : []);
        const pending = dedupePendingTickets(
          tickets.filter((ticket) => ticket.status === "pending_approval"),
        );
        setMoves(pending.filter((ticket) => ticket.workflow_id === "paired_swap" || ticket.workflow_id === "watchdog").length);
        setKits(pending.filter((ticket) => ticket.workflow_id === "supply_swap" || ticket.workflow_id === "po_blocker").length);
        setSelected((current) => {
          if (current && next.regions.some((region) => region.system_code === current)) return current;
          const cut = cliffWeeks(next.regions);
          const worst = [...next.regions].sort((a, b) => {
            const order = { critical: 0, watch: 1, clear: 2 };
            return order[strainOf(a, cut)] - order[strainOf(b, cut)] || (b.burnout_index ?? 0) - (a.burnout_index ?? 0);
          })[0];
          return worst?.system_code ?? null;
        });
        setError(null);
      } catch {
        setError("Strain radar did not load.");
        setDetail(null);
      } finally {
        setLoading(false);
      }
    };
  }, [iso3]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    api
      .countries()
      .then((rows) => {
        if (rows.length) {
          setCountries(rows.map((row) => ({ iso3: row.iso3, name: row.name })).sort((a, b) => a.name.localeCompare(b.name)));
        }
      })
      .catch(() => setCountries(FALLBACK_COUNTRIES));
  }, []);

  const cliff = cliffWeeks(detail?.regions ?? []);
  const ranked = useMemo(() => {
    const regions = detail?.regions ?? [];
    const cut = cliffWeeks(regions);
    return [...regions].sort((a, b) => {
      const order: Record<Strain, number> = { critical: 0, watch: 1, clear: 2 };
      const diff = order[strainOf(a, cut)] - order[strainOf(b, cut)];
      if (diff !== 0) return diff;
      return (b.burnout_index ?? 0) - (a.burnout_index ?? 0);
    });
  }, [detail]);

  const hospital = ranked.find((region) => region.system_code === selected) ?? ranked[0];
  const filtering =
    site.systemCode === hospital?.system_code && site.iso3 === iso3;

  return (
    <div>
      <section
        aria-label="Live network scan"
        className="relative mb-8 overflow-hidden rounded-3xl border border-teal-200/70 bg-gradient-to-br from-[#E7F4F2] via-white to-slate-50 px-5 py-6 shadow-sm sm:px-7 sm:py-7"
      >
        <div
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#0F8A7A]/10 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-teal-200/30 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-wrap items-center gap-3">
          <span className="relative inline-flex h-3 w-3">
            <span
              className={cn(
                "absolute inline-flex h-full w-full rounded-full bg-[#0F8A7A] opacity-60",
                !reduce && "animate-ping",
              )}
            />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-[#0F8A7A]" />
          </span>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#0F8A7A]">
            Watching the network
          </p>
          <span className="rounded-full border border-teal-200/80 bg-white/80 px-2.5 py-0.5 text-sm font-semibold text-teal-800">
            Updates as hospitals report in
          </span>
        </div>
        <h1 className="relative mt-4 max-w-2xl text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Strain radar
        </h1>
        <p className="relative mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
          See which hospitals are under the most pressure — long waits for planned care, and staff
          running too hard — so you can help before things tip over.
        </p>
      </section>

      <label className="mb-6 block max-w-sm">
        <span className="text-sm font-semibold text-slate-500">Country</span>
        <div className="mt-2 flex items-center rounded-full border border-slate-200/90 bg-white px-4 py-2.5 shadow-sm">
          <select
            className="w-full cursor-pointer appearance-none bg-transparent text-sm font-semibold tracking-tight text-slate-800 focus:outline-none"
            value={iso3}
            onChange={(event) => {
              setLocalIso(event.target.value);
              setIso3(event.target.value);
              setSelected(null);
            }}
          >
            {countries.map((country) => (
              <option key={country.iso3} value={country.iso3}>
                {country.name}
              </option>
            ))}
          </select>
        </div>
      </label>

      {!loading && !error && ranked.length > 0 ? (
        <div className="mb-8">
          <MetricExplainer cliffWeeksValue={cliff} />
        </div>
      ) : null}

      {loading ? <LoadingBlock label="Loading hospitals…" /> : null}
      {!loading && error ? <ErrorBlock message={error} onRetry={() => void load()} /> : null}
      {!loading && !error && ranked.length === 0 ? (
        <EmptyBlock title="No hospitals found for this country." lede="Try another country from the list above." />
      ) : null}

      {!loading && !error && hospital ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(280px,32%)]">
          <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500 backdrop-blur">
                <tr>
                  <th className="px-5 py-4 font-semibold">Hospital</th>
                  <th className="px-5 py-4 font-semibold" title={METRIC_TITLES.status}>
                    Status
                  </th>
                  <th
                    className="hidden px-5 py-4 text-right font-semibold sm:table-cell"
                    title={METRIC_TITLES.wait}
                  >
                    Wait
                  </th>
                  <th
                    className="hidden px-5 py-4 text-right font-semibold md:table-cell"
                    title={METRIC_TITLES.burnout}
                  >
                    Burnout
                  </th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((region) => {
                  const tone = strainOf(region, cliff);
                  const active = region.system_code === hospital.system_code;
                  return (
                    <tr
                      key={region.system_code}
                      className={cn(
                        "h-14 cursor-pointer border-t border-slate-100 transition-colors",
                        active ? "bg-[#E7F4F2]" : "hover:bg-slate-50",
                      )}
                      onClick={() => setSelected(region.system_code)}
                    >
                      <td className="px-5">
                        <button
                          type="button"
                          className="text-left text-slate-900"
                          onClick={() => setSelected(region.system_code)}
                        >
                          <span className="block font-semibold tracking-tight">{region.name}</span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                            <span className="font-mono text-slate-400">{region.system_code}</span>
                            {region.zone_name ? (
                              <span className="rounded-full bg-[#E7F4F2] px-2 py-0.5 font-semibold text-[#0F8A7A]">
                                {region.zone_name}
                              </span>
                            ) : region.area_type ? (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">
                                {region.area_type}
                              </span>
                            ) : null}
                            {(region.label_layer || "L2") === "L2" && region.zone_name ? (
                              <span className="font-medium text-slate-400">L2</span>
                            ) : null}
                          </span>
                        </button>
                      </td>
                      <td className="px-5">
                        <StatusChip tone={tone} />
                      </td>
                      <td className="num hidden px-5 text-right font-medium text-slate-700 sm:table-cell">
                        {weeks(region.elective_wait_weeks)}
                      </td>
                      <td className="num hidden px-5 text-right font-medium text-slate-700 md:table-cell">
                        {region.burnout_index ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <HospitalPanel
            region={hospital}
            iso3={iso3}
            country={detail?.country.name || iso3}
            recruit={detail?.international_recruit_pct ?? detail?.country.international_recruit_pct}
            uk={detail?.uk_rtt_2026}
            moves={moves}
            kits={kits}
            reduce={reduce}
            cliff={cliff}
            filtering={filtering}
            onFilter={() =>
              filtering
                ? setHospital(null)
                : setHospital({ iso3, systemCode: hospital.system_code, name: hospital.name })
            }
          />
        </div>
      ) : null}

      {traps.length ? (
        <section className="mt-12 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm md:p-8">
          <span className="mb-3 inline-flex rounded-full border border-red-100 bg-red-50 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#D02125]">
            Data integrity
          </span>
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">Things that can hide the truth</h2>
          <p className="mt-2 text-base leading-relaxed text-slate-500">
            A country average can look fine while one ward is drowning. These checks stay on the page so that does not happen quietly.
          </p>
          <ul className="mt-6 space-y-4">
            {traps.map((trap) => (
              <li key={trap.id} className="rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-base text-slate-800">
                <span className="font-semibold text-slate-900">{trap.id}. {trap.title}. </span>
                <span className="text-slate-500">{trap.detail}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function HospitalPanel({
  region,
  iso3,
  country,
  recruit,
  uk,
  moves,
  kits,
  reduce,
  cliff,
  filtering,
  onFilter,
}: {
  region: Region;
  iso3: string;
  country: string;
  recruit?: number;
  uk?: CountryDetail["uk_rtt_2026"];
  moves: number;
  kits: number;
  reduce: boolean;
  cliff: number;
  filtering: boolean;
  onFilter: () => void;
}) {
  const burnout = region.burnout_index ?? 0;
  const vacancy = region.vacancy_rate_pct ?? 0;
  const projected = projectBurnout(burnout, vacancy);
  const mid = Math.round(((burnout + projected) / 2) * 10) / 10;
  const data = [
    { label: "Now", burnout },
    { label: "+1 qtr", burnout: mid },
    { label: "+2 qtr", burnout: projected },
  ];
  const tone = strainOf(region, cliff);
  const crossedCliff = region.elective_wait_weeks >= cliff;
  const cliffStatus = crossedCliff
    ? "already past it"
    : tone === "critical"
      ? "staff strain is the bigger worry"
      : "still forming";

  return (
    <aside className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm md:p-7">
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#0F8A7A]/10 blur-3xl" />
      <StatusChip tone={tone} />
      <h2 className="mt-4 text-xl font-extrabold tracking-tight text-slate-900">{region.name}</h2>
      <p className="mt-1 text-base text-slate-500">
        {region.zone_name ? (
          <>
            <span className="font-semibold text-slate-700">{region.zone_name}</span>
            <span className="text-slate-300"> · </span>
          </>
        ) : region.area_type ? (
          <>
            <span className="font-semibold text-slate-700">{region.area_type} network</span>
            <span className="text-slate-300"> · </span>
          </>
        ) : null}
        {country}
        {region.hospitals_count ? (
          <>
            <span className="text-slate-300"> · </span>
            {region.hospitals_count.toLocaleString("en-GB")} hospitals
          </>
        ) : null}
        {region.population_thousands ? (
          <>
            <span className="text-slate-300"> · </span>
            about {Math.round(region.population_thousands).toLocaleString("en-GB")}k people
          </>
        ) : null}
      </p>
      {region.geography_note ? (
        <p className="mt-2 text-base leading-snug text-slate-500">
          {region.geography_note}
        </p>
      ) : null}
      <p className="mt-6 text-base font-bold text-slate-900">
        Planned-care wait · <span className="text-[#0F8A7A]">{weeks(region.elective_wait_weeks)}</span>
      </p>
      <p className="mt-1.5 text-base leading-relaxed text-slate-600">
        Danger line for this country:{" "}
        <span className="font-semibold text-slate-800">{weeks(cliff)}</span>
        {" — "}
        {cliffStatus}.
      </p>
      <p className="mt-2 text-base text-slate-500">
        These waits are a modelled 2024 picture for comparison across countries.
      </p>
      <p className="mt-6 text-sm font-semibold text-slate-500">
        Staff strain over the next 6 months
      </p>
      <div className="mt-2 h-[120px] rounded-2xl border border-slate-100 bg-slate-50/80 px-1 pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: 16, bottom: 0 }}>
            <XAxis
              dataKey="label"
              tick={{ fill: "#64748b", fontSize: 11 }}
              axisLine={{ stroke: "#e2e8f0" }}
              tickLine={false}
            />
            <YAxis hide domain={["dataMin - 2", "dataMax + 2"]} />
            <Tooltip
              formatter={(value) => [String(value), "Burnout"]}
              contentStyle={{
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                fontSize: 12,
                boxShadow: "0 8px 24px rgba(18,38,46,0.08)",
              }}
            />
            <Line
              type="monotone"
              dataKey="burnout"
              stroke={tone === "critical" ? "#D02125" : tone === "watch" ? "#B45309" : "#0F8A7A"}
              strokeWidth={2.5}
              dot={{ r: 3, strokeWidth: 0, fill: tone === "critical" ? "#D02125" : "#0F8A7A" }}
              isAnimationActive={!reduce}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-3 text-base leading-relaxed text-slate-500">
        If more than 7% of posts are empty, staff strain rises over the next two quarters.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-700">
          {moves} patient moves waiting
        </span>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-700">
          {kits} medicine decisions waiting
        </span>
      </div>
      {typeof recruit === "number" ? (
        <p className="mt-4 text-base text-slate-500">
          International recruitment is {recruit.toFixed(1)}% of the workforce here.
        </p>
      ) : null}
      {iso3 === "GBR" && uk ? (
        <p className="mt-3 text-base leading-relaxed text-slate-500">
          Latest England waiting-list note ({uk.label}): {uk.pathways_m} million pathways, median{" "}
          {uk.median_weeks} weeks, {uk.pct_within_18w}% within 18 weeks. That figure sits beside the
          modelled wait above, not inside it.
        </p>
      ) : null}
      <Button className="mt-6 w-full" variant={filtering ? "secondary" : "primary"} onClick={onFilter}>
        {filtering ? "Show the whole country again" : "Focus on this hospital"}
      </Button>
    </aside>
  );
}

export default function RadarPage() {
  return (
    <Suspense fallback={<LoadingBlock label="Loading strain radar…" />}>
      <RadarScreen />
    </Suspense>
  );
}
