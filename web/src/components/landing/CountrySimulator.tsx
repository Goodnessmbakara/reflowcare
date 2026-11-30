"use client";

import { useEffect, useRef, useState } from "react";
import { ReceiptDocument, type ReceiptModel } from "@/components/brand/ReceiptDocument";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { formatSwapRoute } from "@/lib/snapshot-data";
import type { RescueResult } from "@/lib/types";
import { prefersReducedMotion, usesPinnedStory } from "@/lib/utils";

type CountryOpt = { iso3: string; name: string };

const FALLBACK: CountryOpt[] = [
  { iso3: "GBR", name: "United Kingdom" },
  { iso3: "NZL", name: "New Zealand" },
  { iso3: "USA", name: "United States" },
  { iso3: "CAN", name: "Canada" },
  { iso3: "IND", name: "India" },
  { iso3: "FIN", name: "Finland" },
  { iso3: "DEU", name: "Germany" },
];

const LAYER =
  "Based on public hospital performance data and published rates for bed days, power, water, and carbon.";

export function CountrySimulator() {
  const sectionRef = useRef<HTMLElement>(null);
  const moveRef = useRef<HTMLDivElement>(null);
  const [countries, setCountries] = useState<CountryOpt[]>(FALLBACK);
  const [iso3, setIso3] = useState("GBR");
  const [phase, setPhase] = useState<"idle" | "running" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [shown, setShown] = useState<RescueResult | null>(null);
  const [share, setShare] = useState<string | null>(null);

  useEffect(() => {
    if (!usesPinnedStory()) return;
    let revert: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      const gsapMod = await import("gsap");
      const st = await import("gsap/ScrollTrigger");
      if (cancelled || !sectionRef.current) return;
      const gsap = gsapMod.default;
      gsap.registerPlugin(st.ScrollTrigger);
      const ctx = gsap.context(() => {
        st.ScrollTrigger.create({
          trigger: sectionRef.current,
          start: "top bottom",
          end: "top 60%",
          scrub: true,
          onUpdate: (self) => {
            if (!moveRef.current) return;
            moveRef.current.style.transform = `translateY(${(1 - self.progress) * 48}px)`;
          },
        });
      }, sectionRef);
      revert = () => ctx.revert();
    })();
    return () => {
      cancelled = true;
      revert?.();
    };
  }, []);

  useEffect(() => {
    let active = true;
    api
      .countries()
      .then((rows) => {
        if (!active || rows.length === 0) return;
        setCountries(
          rows
            .map((row) => ({ iso3: row.iso3, name: row.name }))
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
    setProgress(0.08);
    const reduce = prefersReducedMotion();
    try {
      const data = await api.rescue(iso3);
      if (reduce) {
        setShown(data);
        setProgress(1);
        setPhase("done");
        return;
      }
      const frames = 24;
      for (let i = 1; i <= frames; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 70));
        const t = i / frames;
        setProgress(t);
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
    } catch (err) {
      setPhase("error");
      setShown(null);
      setError(
        err instanceof Error
          ? "The estimate did not return. Retry, or pick another country."
          : "The estimate did not return. Retry, or pick another country.",
      );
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
          ? formatSwapRoute(shown.swap_hint.donor, shown.swap_hint.receiver)
          : null,
        money: shown.gbp_rescued,
        kwh: shown.kwh,
        liters: shown.liters,
        co2: shown.co2e_tonnes,
        stamp: "Estimate",
        method:
          "This is a savings estimate, not a hospital bill. It shows what could be saved by moving waiting patients to quieter hospitals, freeing beds sooner, and redirecting supplies before they expire.",
        layerNote: LAYER,
      }
    : null;

  return (
    <section
      ref={sectionRef}
      id="simulator"
      data-screen="simulator"
      className="relative z-10 bg-canvas"
    >
      <div ref={moveRef} className="mx-auto max-w-[1120px] px-4 pb-24 pt-16 sm:px-6">
        <h2 className="max-w-xl text-2xl font-semibold tracking-[-0.015em] text-ink sm:text-[32px] sm:leading-[1.15]">
          See what your country could save
        </h2>
        <p className="mt-4 max-w-xl text-base text-muted">
          A quick savings estimate for any country — no account needed.
        </p>

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end">
          <label className="block w-full max-w-xs">
            <span className="text-xs font-semibold text-muted">Country</span>
            <select
              className="field mt-2"
              value={iso3}
              onChange={(event) => setIso3(event.target.value)}
              aria-label="Country"
            >
              {countries.map((country) => (
                <option key={country.iso3} value={country.iso3}>
                  {country.name}
                </option>
              ))}
            </select>
          </label>
          <Button size="landing" onClick={() => void estimate()} disabled={phase === "running"}>
            Estimate savings
          </Button>
        </div>

        <div className="mt-8 h-1 w-full max-w-xl overflow-hidden rounded-full bg-hairline" aria-hidden>
          <div className="h-full bg-reflow-teal" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>

        <div className="mt-8 max-w-xl">
          {phase === "error" ? (
            <div role="alert" className="rounded-2xl border border-health-red bg-paper p-6">
              <p className="text-sm text-health-red">{error}</p>
              <Button className="mt-4" size="landing" onClick={() => void estimate()}>
                Retry
              </Button>
            </div>
          ) : null}

          {phase === "idle" ? (
            <div className="rounded-2xl border border-hairline bg-paper p-6">
              <p className="text-sm font-semibold text-ink">Your receipt will land here.</p>
              <p className="mt-2 text-sm text-muted">
                Pick a country and press Estimate savings. It finishes in a few seconds.
              </p>
            </div>
          ) : null}

          {receipt && phase !== "error" ? <ReceiptDocument receipt={receipt} /> : null}

          {phase === "done" && shown?.run_id ? (
            <p className="mt-6 text-sm text-muted">
              Hospital leads approve the real thing in one click.{" "}
              <button type="button" onClick={() => void copyLink()} className="font-semibold text-action">
                Copy share link
              </button>
              {share ? <span className="ml-2 text-ink">{share}</span> : null}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
