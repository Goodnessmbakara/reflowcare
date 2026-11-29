"use client";

import { useEffect, useState } from "react";
import { ReceiptDocument, type ReceiptModel } from "@/components/brand/ReceiptDocument";
import { api } from "@/lib/api";
import type { RescueResult } from "@/lib/types";
import { prefersReducedMotion } from "@/lib/utils";

type CountryOpt = { iso3: string; name: string; label?: string };

const FALLBACK: CountryOpt[] = [
  { iso3: "GBR", name: "United Kingdom", label: "United Kingdom (NHS England)" },
  { iso3: "DEU", name: "Germany", label: "Germany (KHZG)" },
  { iso3: "USA", name: "United States", label: "United States (HHS)" },
  { iso3: "CAN", name: "Canada", label: "Canada (CIHI)" },
  { iso3: "FRA", name: "France", label: "France (Ségur Santé)" },
  { iso3: "AUS", name: "Australia", label: "Australia (Medicare)" },
  { iso3: "NZL", name: "New Zealand", label: "New Zealand (Te Whatu Ora)" },
  { iso3: "FIN", name: "Finland", label: "Finland (Kanta)" },
  { iso3: "NOR", name: "Norway", label: "Norway (Helse Sør-Øst)" },
  { iso3: "SWE", name: "Sweden", label: "Sweden (Region Stockholm)" },
  { iso3: "CHE", name: "Switzerland", label: "Switzerland (BAG)" },
  { iso3: "NLD", name: "Netherlands", label: "Netherlands (VWS)" },
  { iso3: "DNK", name: "Denmark", label: "Denmark (Sundhed)" },
  { iso3: "IRL", name: "Ireland", label: "Ireland (HSE)" },
  { iso3: "ESP", name: "Spain", label: "Spain (SNS)" },
  { iso3: "ITA", name: "Italy", label: "Italy (SSN)" },
  { iso3: "JPN", name: "Japan", label: "Japan (MHLW)" },
  { iso3: "SGP", name: "Singapore", label: "Singapore (MOH)" },
  { iso3: "ZAF", name: "South Africa", label: "South Africa (DoH)" },
  { iso3: "NGA", name: "Nigeria", label: "Nigeria (FMOH)" },
];

const LAYER =
  "L1: synthetic Track 1 performance, 2018–2024. L2: King’s Fund bed-day rate and eco factors. Shown separately, not blended into one unlabeled total.";

export function LandingHero() {
  const [countries, setCountries] = useState<CountryOpt[]>(FALLBACK);
  const [iso3, setIso3] = useState("GBR");
  const [phase, setPhase] = useState<"idle" | "running" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState<RescueResult | null>(null);
  const [share, setShare] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .countries()
      .then((rows) => {
        if (!active || rows.length === 0) return;
        const labeled = new Map(FALLBACK.map((row) => [row.iso3, row.label]));
        setCountries(
          rows
            .map((row) => ({
              iso3: row.iso3,
              name: row.name,
              label: labeled.get(row.iso3) || row.name,
            }))
            .sort((a, b) => a.name.localeCompare(b.name)),
        );
      })
      .catch(() => {
        if (active) setCountries(FALLBACK);
      });
    return () => {
      active = false;
    };
  }, []);

  async function estimate() {
    setPhase("running");
    setError(null);
    setShare(null);
    const reduce = prefersReducedMotion();
    try {
      const data = await api.rescue(iso3);
      if (reduce) {
        setShown(data);
        setPhase("done");
      } else {
        const frames = 24;
        for (let i = 1; i <= frames; i += 1) {
          await new Promise((resolve) => setTimeout(resolve, 70));
          const t = i / frames;
          setShown({
            ...data,
            gbp_rescued: Math.round(data.gbp_rescued * t),
            kwh: Math.round(data.kwh * t),
            liters: Math.round(data.liters * t),
            co2e_tonnes: Math.round(data.co2e_tonnes * t * 100) / 100,
          });
        }
        setShown(data);
        setPhase("done");
      }
      requestAnimationFrame(() => {
        document.getElementById("simulator")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch {
      setPhase("error");
      setShown(null);
      setError("The estimate did not return. Retry, or pick another country.");
    }
  }

  async function copyLink() {
    if (!shown?.run_id || typeof window === "undefined") return;
    const url = `${window.location.origin}/impact/${shown.run_id}`;
    try {
      await navigator.clipboard.writeText(url);
      setShare("Link copied");
    } catch {
      setShare(url);
    }
  }

  const receipt: ReceiptModel | null = shown
    ? {
        institution: shown.country_name,
        documentId: shown.run_id ? `EST-${shown.run_id}` : "Estimate",
        issuedAt: shown.created_at || new Date().toISOString(),
        fromTo: shown.swap_hint
          ? `${shown.swap_hint.donor ?? "Busy site"} → ${shown.swap_hint.receiver ?? "Spare site"}`
          : null,
        money: shown.gbp_rescued,
        kwh: shown.kwh,
        liters: shown.liters,
        co2: shown.co2e_tonnes,
        stamp: "Estimate",
        method:
          "A modelled estimate, not a bill. One country plan: shift elective backlog, shorten excess stays, and rescue kits that would otherwise expire.",
        layerNote: LAYER,
      }
    : null;

  return (
    <>
      <section
        id="hero"
        className="relative flex flex-col items-center justify-center overflow-hidden px-6 pb-10 pt-8 text-center md:px-12"
      >
        <div className="soft-radial-glow pointer-events-none absolute inset-0 -z-10" />

        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50/90 px-3.5 py-1.5 text-sm font-semibold uppercase tracking-wider text-[#0F8A7A] shadow-xs">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#0F8A7A]" />
          UN SDG 12 · SMART HOSPITAL CAPACITY &amp; MEDICINE RESCUE
        </div>

        <h1 className="mb-4 max-w-3xl text-4xl font-extrabold leading-[1.15] tracking-tight text-slate-900 md:text-5xl lg:text-[54px]">
          World&apos;s First AI-Powered
          <br />
          Hospital <span className="text-[#0F8A7A]">Capacity &amp; Supply Co-Pilot</span>
        </h1>

        <p className="mb-6 max-w-2xl text-sm font-normal leading-relaxed text-slate-600 md:text-base">
          When one hospital is overcrowded, a sister hospital down the road often sits on open beds
          and surgical supplies about to expire. ReflowCare spots bottlenecks six months early,
          shifts routine patients to open wards, and moves extra supplies where they are needed.
        </p>

        <OrbitalGraphic />

        <div className="relative z-20 mt-6 flex w-full max-w-xl flex-col items-center justify-center gap-3 px-4 sm:flex-row">
          <div className="relative flex w-full items-center rounded-full border border-slate-200/90 bg-white px-4 py-2.5 shadow-sm transition-colors hover:border-slate-300 sm:w-auto">
            <span className="mr-2 flex items-center justify-center text-base text-slate-500" aria-hidden>
              🌐
            </span>
            <label htmlFor="country-benchmark-select" className="sr-only">
              Select Country Benchmark
            </label>
            <select
              id="country-benchmark-select"
              value={iso3}
              onChange={(event) => setIso3(event.target.value)}
              className="cursor-pointer appearance-none bg-transparent py-0.5 pr-8 text-sm font-semibold tracking-tight text-slate-800 focus:outline-none"
            >
              {countries.map((country) => (
                <option key={country.iso3} value={country.iso3}>
                  {country.label || country.name}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-3.5 text-xs font-bold text-slate-400">
              ▼
            </span>
          </div>
          <button
            type="button"
            onClick={() => void estimate()}
            disabled={phase === "running"}
            className="group flex w-full items-center justify-center gap-2 rounded-full bg-[#9E2F36] px-6 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-[#004058] active:scale-95 disabled:opacity-70 sm:w-auto"
          >
            <span>{phase === "running" ? "Running rescue…" : "Run 15-Second Rescue"}</span>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-xs transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </button>
        </div>
      </section>

      <section id="simulator" className="scroll-mt-24 bg-white px-6 pb-16 md:px-12">
        <div className="mx-auto max-w-xl">
          {phase === "idle" ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-6 text-left">
              <p className="text-sm font-semibold text-slate-900">Your receipt will land here.</p>
              <p className="mt-2 text-sm text-slate-500">
                Pick a country and press Run 15-Second Rescue. It finishes in a few seconds.
              </p>
            </div>
          ) : null}
          {phase === "error" ? (
            <div role="alert" className="rounded-2xl border border-[#9E2F36] bg-white p-6 text-left">
              <p className="text-sm text-[#9E2F36]">{error}</p>
              <button
                type="button"
                onClick={() => void estimate()}
                className="mt-4 rounded-full bg-[#9E2F36] px-5 py-2.5 text-xs font-semibold text-white"
              >
                Retry
              </button>
            </div>
          ) : null}
          {receipt && phase !== "error" ? <ReceiptDocument receipt={receipt} /> : null}
          {phase === "done" && shown?.run_id ? (
            <p className="mt-6 text-sm text-slate-500">
              Hospital leads approve the real thing in one click.{" "}
              <button
                type="button"
                onClick={() => void copyLink()}
                className="font-semibold text-[#004058]"
              >
                Copy share link
              </button>
              {share ? <span className="ml-2 text-slate-900">{share}</span> : null}
            </p>
          ) : null}
        </div>
      </section>
    </>
  );
}

function OrbitalGraphic() {
  return (
    <div
      className="relative my-1 flex h-[260px] w-full max-w-4xl items-center justify-center sm:h-[300px] lg:h-[320px]"
      data-purpose="orbital-network-display"
    >
      <div className="grid-mesh-bg absolute inset-x-8 inset-y-0 -z-10 rounded-3xl border border-slate-200/50 opacity-40" />

      <svg className="pointer-events-none absolute inset-0 h-full w-full" fill="none" viewBox="0 0 900 380">
        <path
          d="M 170 145 C 290 80, 390 130, 450 190"
          opacity="0.6"
          stroke="url(#blue-gradient-line)"
          strokeDasharray="3 3"
          strokeWidth="1.8"
        />
        <path
          d="M 450 190 C 510 250, 640 280, 750 150"
          opacity="0.6"
          stroke="url(#cyan-gradient-line)"
          strokeDasharray="3 3"
          strokeWidth="1.8"
        />
        <path
          d="M 310 260 C 370 290, 520 290, 580 230"
          opacity="0.4"
          stroke="#CBD5E1"
          strokeDasharray="2 2"
          strokeWidth="1.5"
        />
        <defs>
          <linearGradient id="blue-gradient-line" x1="0%" x2="100%" y1="0%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#004058" />
          </linearGradient>
          <linearGradient id="cyan-gradient-line" x1="0%" x2="100%" y1="0%" y2="100%">
            <stop offset="0%" stopColor="#0066FF" />
            <stop offset="100%" stopColor="#EC4899" />
          </linearGradient>
        </defs>
      </svg>

      <a
        href="#simulator"
        className="absolute left-6 top-12 flex items-center gap-2 rounded-full border border-blue-200 bg-white/95 px-4 py-2 text-xs font-semibold text-slate-800 shadow-md transition-all hover:scale-105 md:left-20"
      >
        <span>Run 15s Country Test</span>
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0066FF] text-[10px] text-white">
          ↗
        </span>
      </a>

      <div className="absolute left-10 top-36 flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-100 bg-white p-2 shadow-md transition-transform hover:-translate-y-1 md:left-24">
        <svg className="h-6 w-6 text-[#005EB8]" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-1 11h-4v4h-4v-4H6v-4h4V6h4v4h4v4z" />
        </svg>
      </div>

      <div className="absolute bottom-12 left-32 flex h-11 w-11 items-center justify-center rounded-2xl border border-white bg-emerald-500 p-2.5 text-white shadow-lg transition-transform hover:-translate-y-1 md:left-48">
        <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2z" />
        </svg>
      </div>

      <div className="relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-3xl border border-blue-200/80 bg-gradient-to-tr from-white via-blue-50/50 to-indigo-50 p-3 shadow-2xl md:h-28 md:w-28">
        <div className="absolute inset-0 rounded-3xl bg-blue-400/10 blur-xl" />
        <div className="relative flex flex-col items-center">
          <div className="relative">
            <span className="text-3xl font-black tracking-tighter text-[#004058]">R</span>
            <span className="absolute -right-2 -top-1 text-sm font-black text-[#9E2F36]">+</span>
          </div>
          <div className="mt-0.5 h-1 w-12 rounded-full bg-gradient-to-r from-[#004058] to-[#0066FF]" />
          <span className="mt-1 text-[9px] font-bold uppercase tracking-widest text-[#004058]">
            LIVE SYNC
          </span>
        </div>
      </div>

      <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center text-sm font-light text-slate-300">
        <span className="text-xs">↓</span>
      </div>

      <div className="absolute bottom-14 right-32 flex h-11 w-11 items-center justify-center rounded-2xl border border-white bg-gradient-to-br from-amber-400 via-rose-500 to-purple-600 p-2.5 text-white shadow-lg transition-transform hover:-translate-y-1 md:right-48">
        <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path d="M4.5 10.5C3.67 10.5 3 11.17 3 12s.67 1.5 1.5 1.5h15c.83 0 1.5-.67 1.5-1.5s-.67-1.5-1.5-1.5h-15zM10.5 4.5C10.5 3.67 11.17 3 12 3s1.5.67 1.5 1.5v15c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5v-15z" />
        </svg>
      </div>

      <div className="absolute right-10 top-36 flex h-11 w-11 items-center justify-center rounded-2xl border border-white bg-[#EA4B71] p-2.5 text-white shadow-md transition-transform hover:-translate-y-1 md:right-24">
        <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path d="M12 2C6.48 2 2 6.03 2 11c0 2.87 1.48 5.43 3.79 7.08V22l3.71-2.04c.8.22 1.64.34 2.5.34 5.52 0 10-4.03 10-9s-4.48-9-10-9zm1 13.5l-3-3.2-5 3.2 5.5-5.8 3 3.2 5-3.2-5.5 5.8z" />
        </svg>
      </div>

      <div className="absolute right-4 top-10 flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/95 p-3 text-left shadow-md md:right-16">
        <div className="flex -space-x-2 overflow-hidden">
          <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-blue-500 text-[10px] font-bold text-white">
            DR
          </div>
          <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-teal-600 text-[10px] font-bold text-white">
            RN
          </div>
          <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-indigo-600 text-[10px] font-bold text-white">
            PH
          </div>
        </div>
        <div>
          <div className="text-base font-extrabold leading-none text-slate-900">212+</div>
          <div className="mt-0.5 text-[10px] font-medium leading-tight text-slate-500">
            MD RN PH · <span className="font-bold">32 Countries</span> · 212 hospital networks
            modeled
          </div>
        </div>
      </div>
    </div>
  );
}
