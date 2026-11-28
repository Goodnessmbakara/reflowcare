"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Building2,
  LayoutDashboard,
  Layers,
  Loader2,
  Menu,
  Pill,
  Quote,
  RotateCcw,
  Share2,
  UserCog,
  Users,
  Workflow,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import type { RescueResult } from "@/lib/types";
import { SourceBadge } from "@/components/SourceBadge";
import { AnimatedNumber } from "@/components/landing/AnimatedNumber";
import { ImpactSineWave } from "@/components/landing/ImpactSineWave";
import { LandingFooter } from "@/components/landing/LandingFooter";
import {
  CapacityIllustration,
  EcoIllustration,
  SupplyIllustration,
} from "@/components/landing/PillarIllustrations";
import { ExplorerPreview } from "@/components/landing/ExplorerPreview";
import { SupplyPoolsPreview } from "@/components/landing/SupplyPoolsPreview";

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

const WORKFLOW_CARDS: {
  num: string;
  title: string;
  desc: string;
}[] = [
  {
    num: "01",
    title: "Burnout Watchdog",
    desc: "Flags rising vacancy and burnout trends (r = +0.580) six months before emergency department waits deteriorate.",
  },
  {
    num: "02",
    title: "Paired Load + Swap",
    desc: "Pairs patient-load transfers with matching supply swaps only when both cash and carbon savings stay net positive.",
  },
  {
    num: "03",
    title: "PO Blocker",
    desc: "Holds duplicate orders like 500 surgical kits whenever a sister hospital already holds usable surplus.",
  },
  {
    num: "04",
    title: "CFO & SDG 12 Receipt",
    desc: "One-click approval via Slack, WhatsApp, or Email logs an audit entry and generates a downloadable finance receipt.",
  },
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
  const afterWait = beforeWait !== null ? Math.max(0, beforeWait - result.weeks_cut) : null;
  const supplyRiskAlert = /high|critical|d|f/i.test(result.grades.supply_waste_risk);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* Dark sticky floating pill top bar */}
      <header className="pointer-events-none sticky top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
        <div className="pointer-events-auto mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-full border border-white/15 bg-reflow-teal-deep/95 px-3.5 py-2 text-white shadow-lg shadow-reflow-teal-deep/15 backdrop-blur-md sm:gap-4 sm:px-6 sm:py-2.5">
          <Link href="/" className="shrink-0">
            <Image
              src="/brand/reflowcare-logo-full-dark.svg"
              alt="ReflowCare"
              width={160}
              height={40}
              unoptimized
              priority
              className="h-7 w-auto sm:h-9"
            />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-5 text-xs font-semibold text-slate-200 lg:flex"
          >
            <a href="#story" className="inline-flex items-center gap-1.5 hover:text-white">
              <BookOpen className="h-3.5 w-3.5 text-eco-teal" />
              Story
            </a>
            <a href="#pillars" className="inline-flex items-center gap-1.5 hover:text-white">
              <Layers className="h-3.5 w-3.5 text-eco-teal" />
              Pillars
            </a>
            <a href="#impact" className="inline-flex items-center gap-1.5 hover:text-white">
              <Activity className="h-3.5 w-3.5 text-eco-teal" />
              Impact
            </a>
            <a href="#roles" className="inline-flex items-center gap-1.5 hover:text-white">
              <Users className="h-3.5 w-3.5 text-eco-teal" />
              Roles
            </a>
            <a href="#autopilot" className="inline-flex items-center gap-1.5 hover:text-white">
              <Workflow className="h-3.5 w-3.5 text-eco-teal" />
              Autopilot
            </a>
            <Link
              href="/app/overview"
              className="inline-flex items-center gap-1.5 hover:text-white"
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-eco-teal" />
              Command Center
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="hidden items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/15 sm:inline-flex"
            >
              <Building2 className="h-3.5 w-3.5 text-eco-teal" />
              Facility Sign In
            </Link>
            <button
              type="button"
              onClick={() => setMobileNavOpen((open) => !open)}
              aria-expanded={mobileNavOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white hover:bg-white/10 lg:hidden"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <nav
            aria-label="Mobile navigation"
            className="pointer-events-auto mx-auto mt-2 max-w-6xl rounded-2xl border border-white/15 bg-reflow-teal-deep/95 p-3 text-white shadow-xl backdrop-blur-md lg:hidden"
          >
            <div className="grid gap-1 text-sm font-semibold">
              <a
                href="#story"
                onClick={() => setMobileNavOpen(false)}
                className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-slate-100 hover:bg-white/10"
              >
                <BookOpen className="h-4 w-4 text-eco-teal" />
                Story
              </a>
              <a
                href="#pillars"
                onClick={() => setMobileNavOpen(false)}
                className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-slate-100 hover:bg-white/10"
              >
                <Layers className="h-4 w-4 text-eco-teal" />
                Pillars
              </a>
              <a
                href="#impact"
                onClick={() => setMobileNavOpen(false)}
                className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-slate-100 hover:bg-white/10"
              >
                <Activity className="h-4 w-4 text-eco-teal" />
                Impact
              </a>
              <a
                href="#roles"
                onClick={() => setMobileNavOpen(false)}
                className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-slate-100 hover:bg-white/10"
              >
                <Users className="h-4 w-4 text-eco-teal" />
                Roles
              </a>
              <a
                href="#autopilot"
                onClick={() => setMobileNavOpen(false)}
                className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-slate-100 hover:bg-white/10"
              >
                <Workflow className="h-4 w-4 text-eco-teal" />
                Autopilot
              </a>
              <Link
                href="/app/overview"
                onClick={() => setMobileNavOpen(false)}
                className="mt-1 flex min-h-[44px] items-center justify-between rounded-xl bg-white/10 px-3 text-white hover:bg-white/15"
              >
                <span className="inline-flex items-center gap-2.5">
                  <LayoutDashboard className="h-4 w-4 text-eco-teal" />
                  Command Center
                </span>
                <ArrowRight className="h-4 w-4 text-eco-teal" />
              </Link>
              <Link
                href="/login"
                onClick={() => setMobileNavOpen(false)}
                className="flex min-h-[44px] items-center justify-between rounded-xl px-3 text-slate-100 hover:bg-white/10"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Building2 className="h-4 w-4 text-eco-teal" />
                  Facility Sign In
                </span>
                <ArrowRight className="h-4 w-4 text-eco-teal" />
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">
        {/* Section 1: Hero + 15-Second Rescue + Diagonal Capsule Photos */}
        <section id="hero" className="relative scroll-mt-24 overflow-hidden bg-white">
          <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 pb-10 pt-6 sm:px-6 sm:pb-12 sm:pt-8 lg:grid-cols-12 lg:gap-8 lg:pb-14 lg:pt-10">
            <div className="lg:col-span-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-reflow-teal/80">
                ReflowCare
              </p>
              <h1 className="mt-2 text-[2.05rem] font-bold leading-[1.18] tracking-tight text-reflow-teal-deep sm:text-5xl sm:leading-[1.12] lg:text-[3.15rem]">
                Rebalance beds, medicines, and waste — with receipts.
              </h1>

              <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
                Hospitals already pay for blocked beds and stock that expires unused. ReflowCare
                shifts elective load and near-expiry kits between sister sites, then logs the cash
                and carbon saved. Pick a country and run a live rescue in 15 seconds.
              </p>

              {/* Unified 15-second rescue bar */}
              <div className="mt-6 flex max-w-lg flex-col gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs sm:flex-row sm:items-center">
                <label htmlFor="rescue-country-select" className="sr-only">
                  Select country
                </label>
                <select
                  id="rescue-country-select"
                  value={iso3}
                  onChange={(e) => runRescue(e.target.value, false)}
                  className="min-h-[44px] flex-1 rounded-lg bg-transparent px-3 py-2 text-base font-semibold text-reflow-teal-deep focus:outline-none sm:text-sm"
                >
                  {countries.map((c) => (
                    <option key={c.iso3} value={c.iso3}>
                      {c.name} ({c.iso3})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => runRescue(iso3, true)}
                  disabled={loading}
                  className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-reflow-teal px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-reflow-teal-deep disabled:opacity-60 sm:w-auto"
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

              {error && <p className="mt-3 text-sm font-medium text-health-red">{error}</p>}
            </div>

            {/* Diagonal 45-deg capsule photography composition */}
            <div className="relative mx-auto h-[250px] w-full max-w-[320px] sm:h-[330px] sm:max-w-[440px] lg:col-span-6 lg:h-[350px] lg:max-w-[470px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-3 h-20 w-10 -rotate-45 rounded-full bg-eco-teal/15 sm:right-8 sm:top-4 sm:h-28 sm:w-14"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 left-6 h-20 w-10 -rotate-45 rounded-full border border-health-red/35 sm:bottom-4 sm:left-10 sm:h-28 sm:w-14"
              />

              <div className="absolute left-10 top-1 h-44 w-28 -rotate-45 overflow-hidden rounded-full shadow-md ring-4 ring-white sm:left-14 sm:top-0 sm:h-64 sm:w-40 lg:left-12 lg:h-[272px] lg:w-[168px]">
                <Image
                  src="/wf2/photos/hero-ward.jpg"
                  alt="Clinicians collaborating at an acute hospital ward station"
                  fill
                  priority
                  sizes="(max-width: 640px) 160px, 260px"
                  className="rotate-45 scale-[1.45] object-cover object-top"
                />
              </div>

              <div className="absolute bottom-1 right-8 h-40 w-24 -rotate-45 overflow-hidden rounded-full shadow-md ring-4 ring-white sm:bottom-0 sm:right-8 sm:h-56 sm:w-36 lg:right-10 lg:h-[236px] lg:w-[152px]">
                <Image
                  src="/wf2/photos/hero-pharmacy.jpg"
                  alt="Hospital clinical pharmacist inspecting sterile medication trays"
                  fill
                  sizes="(max-width: 640px) 140px, 220px"
                  className="rotate-45 scale-[1.45] object-cover object-top"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Early story: problem → solution → why it matters */}
        <section id="story" className="scroll-mt-24 border-t border-slate-100 bg-mist/50 py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-reflow-teal/75">
                The story
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-reflow-teal-deep sm:text-3xl">
                One closed loop for capacity, supply, and waste
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Built for ward ops, pharmacy, and health-system finance — so waiting lists, stock,
                and utilities stop being managed as separate problems.
              </p>
            </div>

            <div className="mt-10 grid gap-8 border-t border-slate-200/80 pt-8 md:grid-cols-3 md:gap-10">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-health-red">
                  01 · The problem
                </p>
                <h3 className="mt-2 text-base font-semibold text-reflow-teal-deep">
                  A costly triple trap
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Blocked beds burn cash while elective waits grow. Sister hospitals order more kits
                  while near-expiry stock sits unused. Every idle bed-day and discarded batch also
                  burns electricity, water, and clinical waste.
                </p>
              </div>

              <div className="md:border-l md:border-slate-200/80 md:pl-10">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-reflow-teal">
                  02 · What ReflowCare does
                </p>
                <h3 className="mt-2 text-base font-semibold text-reflow-teal-deep">
                  Forecast, move, and stop waste
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  We forecast where strain is rising, rebalance elective load to open beds, route
                  near-expiry medicines to sites that can use them, and block duplicate purchase
                  orders before sign-off.
                </p>
              </div>

              <div className="md:border-l md:border-slate-200/80 md:pl-10">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-eco-teal">
                  03 · Why it matters
                </p>
                <h3 className="mt-2 text-base font-semibold text-reflow-teal-deep">
                  Cash and carbon, with receipts
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Every rescue returns weeks cut, beds freed, pounds rescued, and verified SDG 12
                  figures for energy, water, waste, and CO₂e — so ops, pharmacy, and finance share
                  one auditable outcome.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Dedicated Live Rescue Preview Dashboard Section */}
        <section id="rescue-result" className="scroll-mt-24 border-t border-slate-100 bg-white py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md shadow-reflow-teal-deep/8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-mist/70 px-5 py-4 sm:px-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-eco-teal">
                      <span
                        className={`h-2 w-2 rounded-full bg-eco-teal ${loading ? "animate-pulse" : ""}`}
                      />
                      {loading ? "Updating rescue…" : "Live Rescue Preview"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <SourceBadge layer="L1" />
                      <SourceBadge layer="L2" />
                    </div>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                    <h2 className="text-xl font-semibold text-reflow-teal-deep sm:text-2xl">
                      {result.country_name} ({result.iso3})
                    </h2>
                    {result.swap_hint && (
                      <span className="rounded-full border border-reflow-teal/20 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-reflow-teal">
                        {result.swap_hint.donor} → {result.swap_hint.receiver}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {result.run_id ? (
                    <Link
                      href={`/impact/${result.run_id}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-reflow-teal px-3.5 py-2 text-xs font-bold text-white hover:bg-reflow-teal-deep"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Share Impact Card
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => runRescue(iso3, false)}
                      disabled={loading}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-reflow-teal px-3.5 py-2 text-xs font-bold text-white hover:bg-reflow-teal-deep disabled:opacity-60"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Share Impact Card
                    </button>
                  )}
                  <Link
                    href={`/app/country/${result.iso3}`}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-reflow-teal-deep hover:bg-mist"
                  >
                    Inspect Country
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => runRescue(result.iso3, false)}
                    disabled={loading}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Re-run
                  </button>
                </div>
              </div>

              {/* Before -> After Wait Strip */}
              <div className="mx-5 mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-reflow-teal/15 bg-reflow-teal-deep px-4 py-3.5 text-white sm:mx-6 sm:px-5">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                    {beforeWait !== null ? "Elective Wait · Before vs. After" : "Weeks Cut"}
                  </p>
                  {beforeWait !== null && afterWait !== null ? (
                    <div className="mt-0.5 flex items-baseline gap-2">
                      <span className="metric-num text-sm text-slate-300 line-through">
                        {beforeWait.toFixed(1)}w
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-eco-teal" aria-hidden="true" />
                      <span className="metric-num text-xl text-white sm:text-2xl">
                        {afterWait.toFixed(1)}w
                      </span>
                    </div>
                  ) : (
                    <p className="mt-0.5 text-sm font-semibold text-white">
                      Regional queue rebalance
                    </p>
                  )}
                </div>

                <p className="hidden text-xs font-medium text-slate-200 md:block">
                  Waste diverted: {result.waste_kg.toLocaleString("en-GB")} kg · Carbon cut:{" "}
                  {result.co2e_tonnes} t CO₂e
                </p>

                <span className="metric-num inline-flex items-center gap-1 rounded-full bg-eco-teal px-3 py-1 text-xs font-bold text-white">
                  <span>
                    −<AnimatedNumber value={result.weeks_cut} decimals={1} suffix="w" />
                  </span>
                  <span>cut</span>
                </span>
              </div>

              {/* 4-column Live KPI Strip */}
              <div className="grid grid-cols-2 gap-3 p-5 sm:gap-4 sm:p-6 lg:grid-cols-4">
                <div className="rounded-lg border border-slate-100 bg-mist/40 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Beds freed
                  </p>
                  <p className="metric-num mt-1 break-words text-lg text-reflow-teal sm:text-2xl">
                    <AnimatedNumber value={result.beds_unlocked} />
                  </p>
                </div>
                <div className="rounded-lg border border-slate-100 bg-mist/40 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Supply £ rescued
                  </p>
                  <p className="metric-num mt-1 break-words text-lg text-reflow-teal sm:text-2xl">
                    <AnimatedNumber value={result.supply_gbp} prefix="£" />
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Total £{result.gbp_rescued.toLocaleString("en-GB")} ·{" "}
                    {result.kits_rescued.toLocaleString("en-GB")} kits
                  </p>
                </div>
                <div className="rounded-lg border border-eco-teal/20 bg-eco-teal/5 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Electricity saved
                  </p>
                  <p className="metric-num mt-1 break-words text-lg text-eco-teal sm:text-2xl">
                    <AnimatedNumber value={result.kwh} suffix=" kWh" />
                  </p>
                </div>
                <div className="rounded-lg border border-eco-teal/20 bg-eco-teal/5 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Water saved
                  </p>
                  <p className="metric-num mt-1 break-words text-lg text-eco-teal sm:text-2xl">
                    <AnimatedNumber value={result.liters} suffix=" L" />
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {result.waste_kg.toLocaleString("en-GB")} kg waste · {result.co2e_tonnes} t
                    CO₂e
                  </p>
                </div>
              </div>

              {/* 3-column Grade Strip */}
              <div className="grid grid-cols-1 gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:grid-cols-3 sm:px-6">
                <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Capacity
                  </p>
                  <p className="metric-num mt-0.5 text-base text-reflow-teal-deep">
                    {result.grades.capacity}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Supply risk
                  </p>
                  <p
                    className={`metric-num mt-0.5 text-base ${
                      supplyRiskAlert ? "text-health-red" : "text-reflow-teal-deep"
                    }`}
                  >
                    {result.grades.supply_waste_risk}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Green Care
                  </p>
                  <p className="metric-num mt-0.5 text-base text-eco-teal">
                    {result.grades.green_care}/100
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <ExplorerPreview />
        <SupplyPoolsPreview />

        {/* Section 2: Mission Split with Skewed Highlight + 3 Open Pillars */}
        <section id="pillars" className="scroll-mt-24 border-t border-slate-100 bg-white py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid items-start gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <h2 className="text-3xl font-semibold leading-tight tracking-tight text-reflow-teal-deep sm:text-4xl">
                  Build a closed loop for{" "}
                  <span className="highlight-skew mt-1 bg-eco-teal text-white">
                    <span>zero-waste care</span>
                  </span>
                </h2>
              </div>

              <div className="lg:col-span-7">
                <p className="text-base leading-relaxed text-slate-600">
                  Waiting lists, expiring pharmacy stock, and rising utility bills are all part of
                  the same capacity problem. ReflowCare gives your operations, pharmacy, and
                  finance teams one shared workspace to move electives to open beds, transfer
                  near-expiry kits across sister hospitals, and log every pound, kilowatt-hour, and
                  kilogram of clinical waste saved.
                </p>
                <div className="mt-7">
                  <Link
                    href="/app/overview"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-reflow-teal/40 px-5 py-2.5 text-sm font-semibold text-reflow-teal transition-colors hover:bg-mist"
                  >
                    Open Command Center
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="mt-16 grid gap-8 sm:mt-24 md:grid-cols-3 md:gap-10">
              <div className="flex items-start gap-5">
                <CapacityIllustration />
                <div>
                  <h3 className="text-lg font-semibold text-reflow-teal-deep">Capacity</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Spot regional wait-time gaps early (12.2w to 19.3w across UK trusts) and open
                    existing acute beds instead of funding new ward capacity.
                  </p>
                  <Link
                    href="/app/simulate"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-reflow-teal hover:underline"
                  >
                    Open capacity simulator →
                  </Link>
                </div>
              </div>

              <div className="flex items-start gap-5">
                <SupplyIllustration />
                <div>
                  <h3 className="text-lg font-semibold text-reflow-teal-deep">Supply</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Flag stock expiring within 60 days when theatre throughput slows, route
                    transfers to sister sites, and stop duplicate purchase orders before sign-off.
                  </p>
                  <Link
                    href="/app/supply"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-reflow-teal hover:underline"
                  >
                    Inspect supply exchange →
                  </Link>
                </div>
              </div>

              <div className="flex items-start gap-5">
                <EcoIllustration />
                <div>
                  <h3 className="text-lg font-semibold text-reflow-teal-deep">
                    Eco (SDG 12)
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Turn every freed bed-day and rescued surgical kit into auditable energy, water,
                    clinical waste, and carbon figures your finance team can verify.
                  </p>
                  <Link
                    href="/app/eco"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-eco-teal hover:underline"
                  >
                    View SDG 12 ledger →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Curved Dotted Impact Wave */}
        <ImpactSineWave />

        {/* Section 4: Role Lenses + 4-Stage Operational Workflows */}
        <section id="roles" className="scroll-mt-24 border-t border-slate-200/70 bg-mist/60 px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-reflow-teal/75">
                Role-Based Access
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
                Built for Ward Ops, Pharmacy, and Finance
              </h2>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              <Link
                href="/app/simulate"
                className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-6 transition-colors hover:border-reflow-teal/40"
              >
                <div>
                  <div className="flex min-h-9 items-center justify-between gap-2">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200/90 bg-mist/60 text-reflow-teal">
                      <UserCog className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                    <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-reflow-teal/20 bg-mist px-2.5 py-1 text-[11px] font-semibold leading-none text-reflow-teal">
                      Capacity · Backlog
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-[-0.01em] text-reflow-teal-deep">
                    For Ward Ops
                  </h3>
                  <p className="mt-2 text-sm font-normal leading-relaxed text-slate-600">
                    Rebalance elective waitlists, trim excess length of stay, and catch nurse
                    burnout two quarters before ED waits spike.
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-reflow-teal group-hover:underline">
                  Simulate load
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>

              <Link
                href="/app/supply"
                className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-6 transition-colors hover:border-reflow-teal/40"
              >
                <div>
                  <div className="flex min-h-9 items-center justify-between gap-2">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200/90 bg-mist/60 text-reflow-teal">
                      <Pill className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                    <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-health-red/20 bg-health-red/10 px-2.5 py-1 text-[11px] font-semibold leading-none text-health-red">
                      60d expiry · PO guard
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-[-0.01em] text-reflow-teal-deep">
                    For Pharmacists
                  </h3>
                  <p className="mt-2 text-sm font-normal leading-relaxed text-slate-600">
                    Track 60-day expiry pools, approve sister-hospital transfers, and block
                    duplicate 500-kit purchase orders automatically.
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-reflow-teal group-hover:underline">
                  Review stock swaps
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>

              <Link
                href="/app/audit"
                className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-6 transition-colors hover:border-reflow-teal/40"
              >
                <div>
                  <div className="flex min-h-9 items-center justify-between gap-2">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200/90 bg-mist/60 text-reflow-teal">
                      <BadgeCheck className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                    <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-eco-teal/20 bg-eco-teal/10 px-2.5 py-1 text-[11px] font-semibold leading-none text-eco-teal">
                      Audit · SDG 12
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-[-0.01em] text-reflow-teal-deep">
                    For Health Authority CFOs
                  </h3>
                  <p className="mt-2 text-sm font-normal leading-relaxed text-slate-600">
                    Adjust bed-day (£562) and utility cost assumptions, review the full approval
                    log, and export SDG 12 savings certificates.
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-reflow-teal group-hover:underline">
                  Inspect audit ledger
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            </div>

            <div id="autopilot" className="scroll-mt-24 mt-14 border-t border-slate-200 pt-10 sm:pt-12">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-reflow-teal/75">
                    Automated Operational Workflows
                  </p>
                  <h3 className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-2xl">
                    Four workflows built around real sign-off
                  </h3>
                </div>
                <Link
                  href="/app/autopilot"
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg bg-reflow-teal px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-reflow-teal-deep sm:w-auto"
                >
                  Launch Autopilot
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-7 overflow-hidden rounded-lg border border-slate-200 bg-white">
                <ol className="grid divide-y divide-slate-200 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
                  {WORKFLOW_CARDS.map((wf, idx) => (
                    <li
                      key={wf.num}
                      className={`p-6 ${
                        idx >= 2 ? "sm:border-t sm:border-slate-200 lg:border-t-0" : ""
                      } ${
                        idx % 2 === 1 ? "sm:border-l sm:border-slate-200 lg:border-l-0" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="metric-num text-xs font-semibold text-slate-400">
                          {wf.num}
                        </span>
                        {idx < WORKFLOW_CARDS.length - 1 && (
                          <ArrowRight
                            aria-hidden="true"
                            className="hidden h-3.5 w-3.5 text-slate-300 lg:block"
                          />
                        )}
                      </div>
                      <p className="mt-3 text-sm font-semibold tracking-[-0.01em] text-reflow-teal-deep">
                        {wf.title}
                      </p>
                      <p className="mt-1.5 text-[13px] font-normal leading-relaxed text-slate-600">
                        {wf.desc}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Editorial Evidence & Data-Integrity Quote Band */}
        <section id="evidence" className="scroll-mt-24 border-t border-slate-100 bg-white px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-reflow-teal/75">
                Evidence
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-reflow-teal-deep sm:text-3xl">
                Why the data matters
              </h2>
              <Quote className="mt-5 h-10 w-10 text-health-red/30" strokeWidth={1.75} />

              <blockquote className="mt-4 text-lg font-medium leading-relaxed text-slate-700 sm:text-2xl">
                Higher budgets alone do not clear waiting lists. New Zealand spends 64% less per
                capita than the US while keeping surgery waits shorter and staff burnout lower.
                Even on the data side, joining annual Q4 workforce surveys straight onto quarterly
                hospital metrics drops{" "}
                <span className="highlight-skew bg-health-red text-white">
                  <span>75% of records</span>
                </span>
                . ReflowCare checks all five reporting traps before turning forecasts into{" "}
                <span className="highlight-skew bg-eco-teal text-white">
                  <span>verified operational savings.</span>
                </span>
              </blockquote>

              <div className="my-7 border-t border-dashed border-slate-300" />

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/app/overview"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-reflow-teal/40 px-4 py-2 text-xs font-bold text-reflow-teal transition-colors hover:bg-mist"
                >
                  <span className="h-2 w-2 rounded-full bg-health-red" />
                  Inspect the 5 Data Traps
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <SourceBadge layer="L1" />
                <SourceBadge layer="L2" />
              </div>
            </div>

            <div className="flex flex-col items-center text-center lg:col-span-5">
              <div className="relative h-56 w-56 sm:h-72 sm:w-72">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rotate-6 rounded-[36px] bg-eco-teal/15"
                />
                <div className="relative h-full w-full -rotate-3 overflow-hidden rounded-[36px] border border-slate-200 bg-white shadow-sm">
                  <Image
                    src="/wf2/photos/evidence-squircle.jpg"
                    alt="ReflowCare clinical operations director reviewing verified health telemetry"
                    fill
                    sizes="288px"
                    className="rotate-3 scale-110 object-cover object-center"
                  />
                </div>
              </div>

              <p className="mt-5 text-base font-semibold text-reflow-teal-deep">
                Data Integrity · Causal Q4 Fill
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Validated R² / MAE models · Signed approvals · Full audit trail
              </p>
            </div>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
