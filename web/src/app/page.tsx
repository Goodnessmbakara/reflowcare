"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Loader2, Menu, X } from "lucide-react";
import { api } from "@/lib/api";
import type { RescueResult } from "@/lib/types";
import { AnimatedNumber } from "@/components/landing/AnimatedNumber";
import { ImpactSineWave } from "@/components/landing/ImpactSineWave";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { ExplorerPreview } from "@/components/landing/ExplorerPreview";
import { SupplyPoolsPreview } from "@/components/landing/SupplyPoolsPreview";
import { DataLegend, ListRow, Metric, Reveal } from "@/components/ui";

type CountryOpt = { iso3: string; name: string; wait_weeks?: number };

const FALLBACK_COUNTRIES: CountryOpt[] = [
  { iso3: "GBR", name: "United Kingdom", wait_weeks: 15.5 },
  { iso3: "NZL", name: "New Zealand", wait_weeks: 6.7 },
  { iso3: "USA", name: "United States", wait_weeks: 7.4 },
  { iso3: "CAN", name: "Canada", wait_weeks: 10.1 },
  { iso3: "IND", name: "India", wait_weeks: 13.8 },
  { iso3: "FIN", name: "Finland", wait_weeks: 8.6 },
];

const INITIAL_GBR_PREVIEW: RescueResult = {
  run_id: "",
  iso3: "GBR",
  country_name: "United Kingdom",
  weeks_cut: 1.51,
  beds_unlocked: 948,
  gbp_rescued: 2235938,
  capacity_gbp: 1612378,
  supply_gbp: 623560,
  kits_rescued: 1834,
  kwh: 68680,
  liters: 686800,
  waste_kg: 9285.4,
  co2e_tonnes: 98.11,
  grades: { capacity: "B", supply_waste_risk: "High", green_care: 49 },
  swap_hint: { donor: "GBR-R02", receiver: "GBR-R06" },
  sources: {
    l1: "10Alytics synthetic Track 1 (2018–2024)",
    l2: "King’s Fund / NPA / eco factors in assumptions.json",
  },
};

const WORKFLOWS = [
  {
    title: "Burnout Watchdog",
    desc: "Flags rising vacancy and burnout trends six months before emergency waits deteriorate.",
  },
  {
    title: "Paired load and swap",
    desc: "Moves elective load with matching supply transfers only when cash and carbon stay net positive.",
  },
  {
    title: "Purchase-order blocker",
    desc: "Holds duplicate orders when a sister hospital already holds usable surplus.",
  },
  {
    title: "CFO and SDG 12 receipt",
    desc: "One-click approval logs an audit entry and generates a downloadable finance receipt.",
  },
];

const NAV = [
  { href: "#story", label: "Story" },
  { href: "#rescue-result", label: "Rescue" },
  { href: "#pillars", label: "Pillars" },
  { href: "#impact", label: "Impact" },
  { href: "#roles", label: "Roles" },
  { href: "/app/overview", label: "Command Center", external: true },
];

export default function RescueLandingPage() {
  const [countries, setCountries] = useState<CountryOpt[]>(FALLBACK_COUNTRIES);
  const [iso3, setIso3] = useState("GBR");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RescueResult>(INITIAL_GBR_PREVIEW);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .countries()
      .then((c) => {
        if (active && c.length > 0) {
          setCountries(
            c.map((x) => ({ iso3: x.iso3, name: x.name, wait_weeks: x.wait_weeks })),
          );
        }
      })
      .catch(() => {
        if (active) setCountries(FALLBACK_COUNTRIES);
      });

    api
      .rescue("GBR")
      .then((data) => {
        if (active) setResult(data);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  async function runRescue(targetIso3: string = iso3, scrollToDashboard = false) {
    setIso3(targetIso3);
    setLoading(true);
    setError(null);
    if (scrollToDashboard) {
      document.getElementById("rescue-result")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
    try {
      const data = await api.rescue(targetIso3);
      setResult(data);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Rescue failed. Check that the API is reachable.",
      );
    } finally {
      setLoading(false);
    }
  }

  const activeCountry = countries.find((c) => c.iso3 === result.iso3);
  const beforeWait = activeCountry?.wait_weeks ?? null;
  const afterWait =
    beforeWait !== null ? Math.max(0, beforeWait - result.weeks_cut) : null;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-40 border-b border-[var(--hairline)] bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-12 max-w-6xl items-center gap-6 px-4 sm:h-14 sm:px-6">
          <Link href="/" className="shrink-0">
            <Image
              src="/brand/reflowcare-logo-full.svg"
              alt="ReflowCare"
              width={160}
              height={40}
              unoptimized
              priority
              className="h-7 w-auto"
            />
          </Link>
          <nav
            aria-label="Primary"
            className="hidden flex-1 items-center justify-center gap-7 lg:flex"
          >
            {NAV.map((item) =>
              item.external ? (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-[13px] font-medium text-slate-500 hover:text-reflow-teal-deep"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-[13px] font-medium text-slate-500 hover:text-reflow-teal-deep"
                >
                  {item.label}
                </a>
              ),
            )}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/login"
              className="hidden text-[13px] font-medium text-reflow-teal hover:opacity-80 sm:inline"
            >
              Facility Sign In
            </Link>
            <button
              type="button"
              onClick={() => setMobileNavOpen((o) => !o)}
              aria-expanded={mobileNavOpen}
              aria-label="Toggle navigation"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-reflow-teal-deep hover:bg-mist lg:hidden"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
        {mobileNavOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-[var(--hairline)] bg-white px-4 py-3 lg:hidden"
          >
            {NAV.map((item) =>
              item.external ? (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileNavOpen(false)}
                  className="block border-b border-[var(--hairline)] py-3 text-[15px] font-medium text-reflow-teal-deep last:border-0"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileNavOpen(false)}
                  className="block border-b border-[var(--hairline)] py-3 text-[15px] font-medium text-reflow-teal-deep last:border-0"
                >
                  {item.label}
                </a>
              ),
            )}
            <Link
              href="/login"
              onClick={() => setMobileNavOpen(false)}
              className="mt-2 block py-3 text-[15px] font-semibold text-reflow-teal"
            >
              Facility Sign In
            </Link>
          </nav>
        )}
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section id="hero" className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-mist/80 via-white to-white" />
          <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
            <p className="text-center text-[13px] font-medium text-reflow-teal">ReflowCare</p>
            <h1 className="mx-auto mt-3 max-w-4xl text-center font-display text-[2.35rem] font-semibold leading-[1.05] tracking-[-0.035em] text-reflow-teal-deep sm:text-6xl lg:text-7xl">
              Rebalance beds, medicines, and waste — with receipts.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-center text-[17px] leading-relaxed text-slate-500 sm:text-xl">
              Hospitals already pay for blocked beds and stock that expires unused. Shift elective
              load and near-expiry kits between sister sites, then see the cash and carbon saved.
            </p>

            <div className="mx-auto mt-9 flex max-w-lg flex-col gap-2 sm:flex-row sm:items-center sm:justify-center">
              <label htmlFor="rescue-country-select" className="sr-only">
                Select country
              </label>
              <select
                id="rescue-country-select"
                value={iso3}
                onChange={(e) => runRescue(e.target.value, false)}
                className="min-h-[48px] flex-1 rounded-full border border-[var(--hairline)] bg-white px-5 text-[15px] font-medium text-reflow-teal-deep focus:outline-none focus:ring-2 focus:ring-reflow-teal/20"
              >
                {countries.map((c) => (
                  <option key={c.iso3} value={c.iso3}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => runRescue(iso3, true)}
                disabled={loading}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-reflow-teal px-7 text-[15px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Running…
                  </>
                ) : (
                  <>
                    Run Rescue
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
            {error && (
              <p className="mt-3 text-center text-sm font-medium text-health-red">{error}</p>
            )}
          </div>
        </section>

        {/* Story */}
        <section id="story" className="scroll-mt-24 border-t border-[var(--hairline)] bg-white py-16 sm:py-24">
          <Reveal className="mx-auto max-w-6xl px-4 sm:px-6">
            <p className="section-label text-center">The story</p>
            <h2 className="mx-auto mt-2 max-w-3xl text-center font-display text-3xl font-semibold tracking-[-0.03em] text-reflow-teal-deep sm:text-5xl">
              One closed loop for capacity, supply, and waste
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-center text-[17px] leading-relaxed text-slate-500">
              Built for ward ops, pharmacy, and health-system finance — so waiting lists, stock,
              and utilities stop being managed as separate problems.
            </p>

            <div className="mx-auto mt-14 grid max-w-5xl gap-12 md:grid-cols-3 md:gap-10">
              {[
                {
                  label: "The problem",
                  title: "A costly triple trap",
                  body: "Blocked beds burn cash while elective waits grow. Sister hospitals order more kits while near-expiry stock sits unused. Idle bed-days also burn electricity, water, and clinical waste.",
                },
                {
                  label: "What ReflowCare does",
                  title: "Forecast, move, stop waste",
                  body: "We forecast where strain is rising, rebalance elective load to open beds, route near-expiry medicines to sites that can use them, and block duplicate purchase orders.",
                },
                {
                  label: "Why it matters",
                  title: "Cash and carbon, with receipts",
                  body: "Every rescue returns weeks cut, beds freed, pounds rescued, and verified SDG 12 figures — so ops, pharmacy, and finance share one auditable outcome.",
                },
              ].map((beat) => (
                <div key={beat.label}>
                  <p className="section-label">{beat.label}</p>
                  <h3 className="mt-2 text-[19px] font-semibold tracking-[-0.015em] text-reflow-teal-deep">
                    {beat.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-slate-500">{beat.body}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </section>

        {/* Featured rescue stage */}
        <section
          id="rescue-result"
          className="scroll-mt-24 border-t border-[var(--hairline)] bg-mist/40 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="section-label">
                  {loading ? "Updating rescue…" : "Live rescue"}
                </p>
                <h2 className="mt-1 font-display text-3xl font-semibold tracking-[-0.03em] text-reflow-teal-deep sm:text-4xl">
                  {result.country_name}
                </h2>
              </div>
              <div className="flex flex-wrap gap-3">
                {result.run_id ? (
                  <Link
                    href={`/impact/${result.run_id}`}
                    className="text-[15px] font-semibold text-reflow-teal hover:opacity-80"
                  >
                    Share impact card
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => runRescue(iso3, false)}
                    disabled={loading}
                    className="text-[15px] font-semibold text-reflow-teal hover:opacity-80 disabled:opacity-50"
                  >
                    Share impact card
                  </button>
                )}
                <Link
                  href={`/app/country/${result.iso3}`}
                  className="text-[15px] font-semibold text-slate-500 hover:text-reflow-teal-deep"
                >
                  Inspect country
                </Link>
              </div>
            </div>

            <div className="mt-12 grid items-end gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="section-label">Elective wait</p>
                {beforeWait !== null && afterWait !== null ? (
                  <p className="mt-2 flex flex-wrap items-baseline gap-3">
                    <span className="metric-num text-2xl text-slate-400 line-through sm:text-3xl">
                      {beforeWait.toFixed(1)}w
                    </span>
                    <ArrowRight className="h-5 w-5 text-eco-teal" aria-hidden="true" />
                    <span className="metric-num text-5xl text-reflow-teal-deep sm:text-6xl">
                      {afterWait.toFixed(1)}
                      <span className="text-3xl">w</span>
                    </span>
                  </p>
                ) : (
                  <p className="metric-num mt-2 text-5xl text-reflow-teal-deep sm:text-6xl">
                    −<AnimatedNumber value={result.weeks_cut} decimals={1} />w
                  </p>
                )}
                <p className="mt-3 text-[17px] text-slate-500">
                  −<AnimatedNumber value={result.weeks_cut} decimals={1} /> weeks cut ·{" "}
                  <AnimatedNumber value={result.beds_unlocked} /> beds freed · £
                  <AnimatedNumber value={result.gbp_rescued} /> rescued
                </p>
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:col-span-5">
                <Metric
                  label="Electricity"
                  value={<AnimatedNumber value={result.kwh} suffix=" kWh" />}
                  tone="eco"
                  size="sm"
                />
                <Metric
                  label="Water"
                  value={<AnimatedNumber value={result.liters} suffix=" L" />}
                  tone="eco"
                  size="sm"
                />
                <Metric
                  label="Waste diverted"
                  value={`${result.waste_kg.toLocaleString("en-GB")} kg`}
                  tone="eco"
                  size="sm"
                />
                <Metric
                  label="Carbon"
                  value={`${result.co2e_tonnes} t CO₂e`}
                  tone="eco"
                  size="sm"
                />
              </div>
            </div>
            <DataLegend className="mt-10" />
          </div>
        </section>

        <ExplorerPreview />
        <SupplyPoolsPreview />

        {/* Pillars */}
        <section id="pillars" className="scroll-mt-24 border-t border-[var(--hairline)] py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <p className="section-label">Three pillars</p>
            <h2 className="mt-2 max-w-2xl font-display text-3xl font-semibold tracking-[-0.03em] text-reflow-teal-deep sm:text-4xl">
              Capacity, supply, and eco — in one workspace
            </h2>
            <div className="mt-10 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
              <ListRow
                href="/app/simulate"
                title="Capacity"
                description="Spot regional wait gaps early and open existing acute beds instead of funding new wards."
              />
              <ListRow
                href="/app/supply"
                title="Supply"
                description="Flag stock expiring within 60 days, route transfers, and stop duplicate purchase orders."
              />
              <ListRow
                href="/app/eco"
                title="Eco (SDG 12)"
                description="Turn every freed bed-day and rescued kit into auditable energy, water, waste, and carbon."
              />
            </div>
          </div>
        </section>

        <ImpactSineWave />

        {/* Roles + workflows */}
        <section id="roles" className="scroll-mt-24 border-t border-[var(--hairline)] py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <p className="section-label">Built for the people who sign off</p>
            <h2 className="mt-2 max-w-2xl font-display text-3xl font-semibold tracking-[-0.03em] text-reflow-teal-deep sm:text-4xl">
              Ward ops, pharmacy, and finance
            </h2>
            <div className="mt-10 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
              <ListRow
                href="/app/simulate"
                title="Ward Operations"
                description="Rebalance elective waitlists and catch burnout before ED waits spike."
              />
              <ListRow
                href="/app/supply"
                title="Pharmacists"
                description="Track 60-day expiry pools and approve sister-hospital transfers."
              />
              <ListRow
                href="/app/audit"
                title="Health Authority CFOs"
                description="Review assumptions, the approval log, and export SDG 12 savings certificates."
              />
            </div>

            <div id="autopilot" className="scroll-mt-24 mt-20">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="section-label">Autopilot</p>
                  <h3 className="mt-1 font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
                    Four workflows around real sign-off
                  </h3>
                </div>
                <Link
                  href="/app/autopilot"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-reflow-teal px-5 text-[15px] font-semibold text-white hover:opacity-90"
                >
                  Launch Autopilot
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <ol className="mt-10 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
                {WORKFLOWS.map((wf, i) => (
                  <li key={wf.title} className="flex gap-6 py-5 sm:gap-10">
                    <span className="metric-num w-8 shrink-0 text-slate-300">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <p className="text-[17px] font-semibold text-reflow-teal-deep">{wf.title}</p>
                      <p className="mt-1 text-[15px] leading-relaxed text-slate-500">{wf.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Evidence */}
        <section
          id="evidence"
          className="scroll-mt-24 border-t border-[var(--hairline)] bg-mist/40 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
            <p className="section-label">Evidence</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-[-0.03em] text-reflow-teal-deep sm:text-4xl">
              Why the data matters
            </h2>
            <blockquote className="mt-8 text-left text-[19px] font-medium leading-relaxed text-slate-600 sm:text-2xl sm:leading-snug">
              Higher budgets alone do not clear waiting lists. New Zealand spends 64% less per
              capita than the US while keeping surgery waits shorter and staff burnout lower. Even
              joining annual Q4 workforce surveys straight onto quarterly hospital metrics drops 75%
              of records. ReflowCare checks all five reporting traps before turning forecasts into
              verified operational savings.
            </blockquote>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/app/overview"
                className="text-[15px] font-semibold text-reflow-teal hover:opacity-80"
              >
                Inspect the five data traps
              </Link>
              <DataLegend />
            </div>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
