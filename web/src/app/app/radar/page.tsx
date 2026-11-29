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
import { StatusChip } from "@/components/brand/StatusChip";
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader } from "@/components/brand/PageStates";
import { Button } from "@/components/ui/button";
import { SourceBadge } from "@/components/SourceBadge";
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
        const pending = tickets.filter((ticket) => ticket.status === "pending_approval");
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
      <PageHeader
        title="Strain radar"
        lede="Hospitals ranked by burnout and the wait cliff forming in front of them."
      />
      <label className="mb-8 block max-w-xs">
        <span className="text-xs font-semibold text-muted">Country</span>
        <select
          className="field mt-2"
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
      </label>

      {loading ? <LoadingBlock label="Loading hospitals…" /> : null}
      {!loading && error ? <ErrorBlock message={error} onRetry={() => void load()} /> : null}
      {!loading && !error && ranked.length === 0 ? (
        <EmptyBlock title="No hospitals in this country." />
      ) : null}

      {!loading && !error && hospital ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="overflow-hidden rounded-lg border border-hairline bg-paper">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-canvas text-xs text-muted">
                <tr>
                  <th className="px-4 py-4 font-normal">Hospital</th>
                  <th className="px-4 py-4 font-normal">Status</th>
                  <th className="hidden px-4 py-4 text-right font-normal sm:table-cell">Wait</th>
                  <th className="hidden px-4 py-4 text-right font-normal md:table-cell">Burnout</th>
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
                        "h-12 cursor-pointer border-t border-hairline",
                        active ? "bg-teal-wash" : "hover:bg-teal-wash/50",
                      )}
                      onClick={() => setSelected(region.system_code)}
                    >
                      <td className="px-4">
                        <button type="button" className="text-left text-ink" onClick={() => setSelected(region.system_code)}>
                          <span className="block font-semibold">{region.name}</span>
                          <span className="text-xs text-muted">{region.system_code}</span>
                        </button>
                      </td>
                      <td className="px-4">
                        <StatusChip tone={tone} />
                      </td>
                      <td className="num hidden px-4 text-right sm:table-cell">{weeks(region.elective_wait_weeks)}</td>
                      <td className="num hidden px-4 text-right md:table-cell">{region.burnout_index ?? "—"}</td>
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
        <section className="mt-12">
          <h2 className="text-sm font-semibold text-ink">Data integrity</h2>
          <p className="mt-2 text-xs text-muted">
            <SourceBadge layer="L1" /> Synthetic series. These checks stay visible so a national average cannot hide a ward.
          </p>
          <ul className="mt-4 space-y-4">
            {traps.map((trap) => (
              <li key={trap.id} className="text-sm text-ink">
                <span className="font-semibold">{trap.id}. {trap.title}. </span>
                <span className="text-muted">{trap.detail}</span>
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
  const cliffLabel =
    region.elective_wait_weeks >= cliff
      ? "Wait cliff now"
      : tone === "critical"
        ? "Burnout is the risk"
        : "Wait cliff forming";

  return (
    <aside className="rounded-lg border border-hairline bg-paper p-6">
      <StatusChip tone={tone} />
      <h2 className="mt-4 text-xl font-semibold tracking-[-0.01em] text-ink">{region.name}</h2>
      <p className="mt-2 text-sm text-muted">{country}</p>
      <p className="mt-6 text-sm font-semibold text-ink">
        {cliffLabel} · {weeks(region.elective_wait_weeks)} elective
      </p>
      <p className="mt-2 text-xs text-muted">
        <SourceBadge layer="L1" /> 2024 synthetic wait. Not the 2026 NHS median.
      </p>
      <p className="mt-6 text-xs text-muted">Burnout, next 6 months</p>
      <div className="mt-2 h-[120px]">
        <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 16, left: 16, bottom: 0 }}>
            <XAxis dataKey="label" tick={{ fill: "#5C6C73", fontSize: 12 }} axisLine={{ stroke: "#D9E2E5" }} tickLine={false} />
            <YAxis hide domain={["dataMin - 2", "dataMax + 2"]} />
            <Tooltip
              formatter={(value) => [String(value), "Burnout"]}
              contentStyle={{ border: "1px solid #D9E2E5", borderRadius: 8, fontSize: 12 }}
            />
            <Line
              type="monotone"
              dataKey="burnout"
              stroke={tone === "clear" ? "#0C6B80" : "#B45309"}
              strokeWidth={2}
              dot={false}
              isAnimationActive={!reduce}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs text-muted">
        <SourceBadge layer="L1" /> Forecast uses the watchdog rule: vacancy above 7% adds burnout over two quarters.
      </p>
      <p className="mt-4 text-sm text-ink">
        {moves} pending moves · {kits} expiring-kit decisions
      </p>
      {typeof recruit === "number" ? (
        <p className="mt-2 text-xs text-muted">
          <SourceBadge layer="L1" /> International recruitment {recruit.toFixed(1)}% of the workforce.
        </p>
      ) : null}
      {iso3 === "GBR" && uk ? (
        <p className="mt-4 text-xs text-muted">
          <SourceBadge layer="L2" /> {uk.label}: {uk.pathways_m} million pathways, median {uk.median_weeks} weeks, {uk.pct_within_18w}% within 18 weeks. Separate from the synthetic wait above.
        </p>
      ) : null}
      <Button className="mt-6" variant={filtering ? "secondary" : "primary"} onClick={onFilter}>
        {filtering ? "Clear hospital filter" : "Filter decisions to this hospital"}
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
