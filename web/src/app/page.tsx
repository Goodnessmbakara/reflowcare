"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  BadgeCheck,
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
import { SectionRail } from "@/components/landing/SectionRail";

type CountryOpt = { iso3: string; name: string };

const FALLBACK_COUNTRIES: CountryOpt[] = [
  { iso3: "GBR", name: "United Kingdom" },
  { iso3: "NZL", name: "New Zealand" },
  { iso3: "USA", name: "United States" },
  { iso3: "CAN", name: "Canada" },
  { iso3: "IND", name: "India" },
  { iso3: "FIN", name: "Finland" },
];

const WORKFLOW_CARDS: {
  num: string;
  title: string;
  desc: string;
}[] = [
  {
    num: "01",
    title: "Burnout Watchdog",
    desc: "Alerts 2 quarters ahead when vacancy → burnout (r = +0.580) threatens ER 4-hr care.",
  },
  {
    num: "02",
    title: "Paired Load + Swap",
    desc: "Emits patient-rebalance + supply-transfer tickets only when net £ and net CO₂e are positive.",
  },
  {
    num: "03",
    title: "PO Blocker",
    desc: "Intercepts “Order 500 Surgical Kits” when sister-hospital surplus covers demand.",
  },
  {
    num: "04",
    title: "CFO & SDG 12 Receipt",
    desc: "Signed WhatsApp/Slack/Email approval writes an immutable audit row and downloadable certificate.",
  },
];

export default function RescueLandingPage() {
  const [countries, setCountries] = useState<CountryOpt[]>(FALLBACK_COUNTRIES);
  const [iso3, setIso3] = useState("GBR");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RescueResult | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    api
      .countries()
      .then((c) => {
        if (c.length > 0) {
          setCountries(c.map((x) => ({ iso3: x.iso3, name: x.name })));
        }
      })
      .catch(() => setCountries(FALLBACK_COUNTRIES));
  }, []);

  async function runRescue(targetIso3: string = iso3) {
    setIso3(targetIso3);
    setLoading(true);
    setError(null);
    try {
      const data = await api.rescue(targetIso3);
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Rescue failed — is the API running?");
    } finally {
      setLoading(false);
    }
  }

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
            className="hidden items-center gap-6 text-xs font-semibold text-slate-200 md:flex"
          >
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
            <a
              href="#hero"
              className="whitespace-nowrap rounded-full bg-eco-teal px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-eco-teal/90 sm:px-4"
            >
              Run Rescue
            </a>
            <button
              type="button"
              onClick={() => setMobileNavOpen((open) => !open)}
              aria-expanded={mobileNavOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white hover:bg-white/10 md:hidden"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <nav
            aria-label="Mobile navigation"
            className="pointer-events-auto mx-auto mt-2 max-w-6xl rounded-2xl border border-white/15 bg-reflow-teal-deep/95 p-3 text-white shadow-xl backdrop-blur-md md:hidden"
          >
            <div className="grid gap-1 text-sm font-semibold">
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
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">
        {/* Section 1: Hero + 15-Second Rescue + Diagonal Capsule Photos */}
        <section id="hero" className="relative scroll-mt-24 overflow-hidden bg-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-12 pt-8 sm:px-6 sm:pb-20 sm:pt-14 lg:grid-cols-12 lg:pb-24 lg:pt-20">
            <div className="lg:col-span-6">
              <h1 className="text-[2.15rem] font-bold uppercase leading-[1.05] tracking-tight text-reflow-teal-deep sm:text-5xl lg:text-[3.4rem]">
                Capacity &amp; Supply
                <br />
                Autopilot
              </h1>
              <p className="mt-2 text-lg font-medium uppercase tracking-wide text-slate-500 sm:text-2xl">
                For Zero-Waste Care
              </p>

              <p className="mt-5 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
                Rebalance hospital waits, rescue expiring medical supplies, and cut energy and
                waste — tested in 15 seconds, no login.
              </p>

              {/* Unified 15-second rescue bar */}
              <div className="mt-7 flex max-w-md flex-col gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs sm:mt-8 sm:flex-row sm:items-center">
                <label htmlFor="rescue-country-select" className="sr-only">
                  Select country
                </label>
                <select
                  id="rescue-country-select"
                  value={iso3}
                  onChange={(e) => setIso3(e.target.value)}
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
                  onClick={() => runRescue(iso3)}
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
            <div className="relative mx-auto h-[270px] w-full max-w-[330px] sm:h-[390px] sm:max-w-[460px] lg:col-span-6 lg:h-[420px] lg:max-w-[480px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-6 h-24 w-12 -rotate-45 rounded-full bg-eco-teal/15 sm:h-32 sm:w-16"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-6 left-8 h-24 w-12 -rotate-45 rounded-full border border-health-red/35 sm:h-32 sm:w-16"
              />

              <div className="absolute left-8 top-1 h-44 w-24 -rotate-45 overflow-hidden rounded-full shadow-md ring-4 ring-white sm:left-12 sm:top-0 sm:h-64 sm:w-40">
                <Image
                  src="/wf2/photos/hero-ward.jpg"
                  alt="Clinicians collaborating at an acute hospital ward station"
                  fill
                  priority
                  sizes="260px"
                  className="rotate-45 scale-[1.45] object-cover object-top"
                />
              </div>

              <div className="absolute bottom-1 right-4 h-40 w-24 -rotate-45 overflow-hidden rounded-full shadow-md ring-4 ring-white sm:bottom-0 sm:right-2 sm:h-56 sm:w-36">
                <Image
                  src="/wf2/photos/hero-pharmacy.jpg"
                  alt="Hospital clinical pharmacist inspecting sterile medication trays"
                  fill
                  sizes="220px"
                  className="rotate-45 scale-[1.45] object-cover object-top"
                />
              </div>
            </div>
          </div>

          {/* Live animated Rescue Result Stage */}
          {result && (
            <div id="rescue-result" className="relative mx-auto max-w-6xl px-4 pb-16 sm:px-6">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-mist/70 px-5 py-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-eco-teal">
                        15-Second Autopilot Result
                      </span>
                      <SourceBadge layer="L1" />
                      <SourceBadge layer="L2" />
                    </div>
                    <h2 className="mt-1 text-xl font-semibold text-reflow-teal-deep">
                      {result.country_name} ({result.iso3})
                      <span className="ml-2 text-xs font-medium text-slate-500">
                        Run {result.run_id}
                      </span>
                    </h2>
                  </div>

                  <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
                    <Link
                      href={`/impact/${result.run_id}`}
                      className="col-span-2 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-reflow-teal px-4 py-2 text-xs font-bold text-white hover:bg-reflow-teal-deep sm:col-span-1"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Share Impact Card
                    </Link>
                    <Link
                      href={`/app/country/${result.iso3}`}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-reflow-teal-deep hover:bg-mist"
                    >
                      Inspect Country
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => runRescue(result.iso3)}
                      disabled={loading}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Run again
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:gap-4 sm:p-5 lg:grid-cols-6">
                  <div className="rounded-lg border border-slate-100 bg-mist/40 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Weeks cut
                    </p>
                    <p className="metric-num mt-1 break-words text-lg text-reflow-teal sm:text-2xl">
                      <AnimatedNumber value={result.weeks_cut} decimals={1} suffix="w" />
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-mist/40 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Beds unlocked
                    </p>
                    <p className="metric-num mt-1 break-words text-lg text-reflow-teal sm:text-2xl">
                      <AnimatedNumber value={result.beds_unlocked} />
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-mist/40 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      £ rescued
                    </p>
                    <p className="metric-num mt-1 break-words text-lg text-reflow-teal sm:text-2xl">
                      <AnimatedNumber value={result.gbp_rescued} prefix="£" />
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-mist/40 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Kits rescued
                    </p>
                    <p className="metric-num mt-1 break-words text-lg text-reflow-teal sm:text-2xl">
                      <AnimatedNumber value={result.kits_rescued} />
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
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-xs">
                  <span className="font-semibold text-eco-teal">
                    Waste diverted: {result.waste_kg.toLocaleString("en-GB")} kg · Carbon cut:{" "}
                    {result.co2e_tonnes} t CO₂e
                  </span>
                  <span className="text-slate-500">
                    Capacity £{result.capacity_gbp.toLocaleString("en-GB")} + Supply £
                    {result.supply_gbp.toLocaleString("en-GB")}
                  </span>
                </div>

                <div className="grid gap-4 border-t border-slate-100 bg-slate-50/50 p-5 sm:grid-cols-3">
                  <GradeCard
                    title="Capacity grade"
                    value={result.grades.capacity}
                    icon="/wf2/icon-capacity.svg"
                    banner="/wf2/photos/hero-ward.jpg"
                  />
                  <GradeCard
                    title="Supply waste risk"
                    value={result.grades.supply_waste_risk}
                    icon="/wf2/icon-supply.svg"
                    banner="/wf2/photos/sine-supplies.jpg"
                    valueTone={
                      /high|critical|d|f/i.test(result.grades.supply_waste_risk)
                        ? "red"
                        : "default"
                    }
                  />
                  <GradeCard
                    title="Green Care score"
                    value={`${result.grades.green_care} / 100`}
                    icon="/wf2/icon-eco.svg"
                    banner="/wf2/photos/sine-eco.jpg"
                    valueTone="eco"
                  />
                </div>
              </div>
            </div>
          )}
        </section>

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
                  Most teams treat waitlists, pharmacy expiry, and hospital utilities as separate
                  spreadsheets. ReflowCare connects the official 32-country, 212-region Track 1
                  telemetry with cited 2025–2026 benchmarks so directors rebalance backlogs,
                  pharmacists swap expiring stock before write-off, and CFOs book electricity,
                  water, waste, and cash savings on the same day.
                </p>
                <div className="mt-6">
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

            <div className="mt-10 grid gap-8 sm:mt-16 md:grid-cols-3 md:gap-10">
              <div className="flex items-start gap-5">
                <CapacityIllustration />
                <div>
                  <h3 className="text-lg font-semibold text-reflow-teal-deep">Capacity</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Close intra-country regional wait gaps (12.2w–19.3w in the UK) and unlock acute
                    beds without building energy-hungry new wings.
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
                    Predict 60-day expiry risk from workforce slowdowns, auto-swap stock across
                    sister hospitals, and intercept duplicate purchase orders.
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
                    Convert every avoided bed-day and rescued surgical kit into editable kWh, water
                    liters, clinical waste, and CO₂e receipts.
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

        {/* Section 4: Role Lenses + 4-Stage Deterministic Automation Pipeline */}
        <section id="roles" className="scroll-mt-24 border-t border-slate-200/70 bg-mist/60 px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-reflow-teal/75">
                Role-Locked Permissions
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl">
                One autopilot. Three role lenses.
              </h2>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              <Link
                href="/app/simulate"
                className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-6 transition-colors hover:border-reflow-teal/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200/90 bg-mist/60 text-reflow-teal">
                      <UserCog className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      Capacity · Backlog
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-[-0.01em] text-reflow-teal-deep">
                    For Ward Ops
                  </h3>
                  <p className="mt-2 text-sm font-normal leading-relaxed text-slate-600">
                    Rebalance elective backlog, compress excess length of stay, and monitor the
                    2-quarter burnout crash clock.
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
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200/90 bg-mist/60 text-reflow-teal">
                      <Pill className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      60d expiry · PO guard
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-[-0.01em] text-reflow-teal-deep">
                    For Pharmacists
                  </h3>
                  <p className="mt-2 text-sm font-normal leading-relaxed text-slate-600">
                    Monitor 60-day expiry pools, approve sister-hospital swaps, and test or block
                    duplicate 500-kit purchase orders.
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
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200/90 bg-mist/60 text-reflow-teal">
                      <BadgeCheck className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      Audit · SDG 12
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-[-0.01em] text-reflow-teal-deep">
                    For Health Authority CFOs
                  </h3>
                  <p className="mt-2 text-sm font-normal leading-relaxed text-slate-600">
                    Edit £562/bed-day and eco unit assumptions, inspect the append-only IAM audit log,
                    and export SDG 12 certificates.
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
                    Not a Chatbot — Four Live Workflows
                  </p>
                  <h3 className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-2xl">
                    Deterministic n8n automation with local fallback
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
        <section id="story" className="scroll-mt-24 border-t border-slate-100 bg-white px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Quote className="h-10 w-10 text-health-red/30" strokeWidth={1.75} />

              <blockquote className="mt-4 text-lg font-medium leading-relaxed text-slate-700 sm:text-2xl">
                Spend alone does not buy shorter waits — New Zealand spends 64% less than the US yet
                delivers faster surgery and lower burnout. And a naive join on annual Q4 workforce
                data silently drops{" "}
                <span className="highlight-skew bg-health-red text-white">
                  <span>75% of quarterly rows</span>
                </span>
                . ReflowCare audits all five data traps and turns forecasts into{" "}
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
                5 Data Traps · Causal Q4 Fill
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Real R² / MAE Models · Signed Webhooks · Zero Black-Box Chat
              </p>
            </div>
          </div>
        </section>
      </main>

      <LandingFooter />
      <SectionRail />
    </div>
  );
}

function GradeCard({
  title,
  value,
  icon,
  banner,
  valueTone = "default",
}: {
  title: string;
  value: string;
  icon: string;
  banner: string;
  valueTone?: "default" | "red" | "eco";
}) {
  const valueClass =
    valueTone === "red"
      ? "text-health-red"
      : valueTone === "eco"
        ? "text-eco-teal"
        : "text-reflow-teal-deep";
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="relative h-20 w-full overflow-hidden border-b border-slate-100">
        <Image src={banner} alt={title} fill sizes="360px" className="object-cover" />
      </div>
      <div className="flex items-center gap-3 p-4">
        <Image src={icon} alt="" width={36} height={36} unoptimized />
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {title}
          </p>
          <p className={`metric-num text-lg ${valueClass}`}>{value}</p>
        </div>
      </div>
    </div>
  );
}
