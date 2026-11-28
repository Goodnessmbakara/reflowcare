"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { api } from "@/lib/api";
import type { RescueResult } from "@/lib/types";
import { DataFooter } from "@/components/DataFooter";
import { DataLegend, GhostButton, PrimaryButton } from "@/components/ui";

export default function ImpactCardPage() {
  const params = useParams<{ runId: string }>();
  const [data, setData] = useState<RescueResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!params.runId) return;
    api
      .getRescue(params.runId)
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Not found"));
  }, [params.runId]);

  async function copyShareLink() {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="border-b border-[var(--hairline)] bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-12 max-w-lg items-center justify-between gap-3 px-4 sm:h-14">
          <Link href="/" className="shrink-0">
            <Image
              src="/brand/reflowcare-logo-full.svg"
              alt="ReflowCare"
              width={128}
              height={32}
              unoptimized
              className="h-7 w-auto"
            />
          </Link>
          <div className="flex items-center gap-4 text-[13px] font-semibold text-reflow-teal">
            <button type="button" onClick={copyShareLink} className="hover:opacity-80">
              {copied ? (
                <span className="inline-flex items-center gap-1">
                  <Check className="h-3.5 w-3.5 text-ok-green" />
                  Copied
                </span>
              ) : (
                "Copy link"
              )}
            </button>
            <button type="button" onClick={() => window.print()} className="hover:opacity-80">
              Print
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-12">
        {error && <p className="text-sm text-health-red">{error}</p>}
        {!data && !error && <p className="text-[15px] text-slate-500">Loading certificate…</p>}
        {data && (
          <article>
            <p className="section-label">Rescue impact</p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.03em] text-reflow-teal-deep">
              {data.country_name}
            </h1>
            <p className="mt-1 text-[13px] text-slate-400">Run {data.run_id}</p>

            <dl className="mt-10 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
              <Row label="Weeks cut" value={data.weeks_cut} />
              <Row label="Beds unlocked" value={data.beds_unlocked.toLocaleString("en-GB")} />
              <Row label="£ rescued" value={`£${data.gbp_rescued.toLocaleString("en-GB")}`} />
              <Row label="Kits rescued" value={data.kits_rescued.toLocaleString("en-GB")} />
              <Row label="Electricity" value={`${data.kwh.toLocaleString("en-GB")} kWh`} eco />
              <Row label="Water" value={`${data.liters.toLocaleString("en-GB")} L`} eco />
              <Row label="Waste" value={`${data.waste_kg} kg`} eco />
              <Row label="Carbon" value={`${data.co2e_tonnes} t CO₂e`} eco />
            </dl>

            <div className="mt-8 grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="section-label">Capacity</p>
                <p className="metric-num mt-1 text-xl text-reflow-teal-deep">
                  {data.grades.capacity}
                </p>
              </div>
              <div>
                <p className="section-label">Supply risk</p>
                <p className="metric-num mt-1 text-xl text-reflow-teal-deep">
                  {data.grades.supply_waste_risk}
                </p>
              </div>
              <div>
                <p className="section-label">Green Care</p>
                <p className="metric-num mt-1 text-xl text-eco-teal">
                  {data.grades.green_care}/100
                </p>
              </div>
            </div>

            <DataLegend className="mt-8" />

            <div className="mt-8 flex flex-wrap gap-3">
              <PrimaryButton href="/">New run</PrimaryButton>
              <GhostButton href="/app/overview">Command Center</GhostButton>
            </div>
          </article>
        )}
      </main>
      <DataFooter />
    </div>
  );
}

function Row({
  label,
  value,
  eco = false,
}: {
  label: string;
  value: string | number;
  eco?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3.5">
      <dt className="text-[15px] text-slate-500">{label}</dt>
      <dd className={`metric-num text-[17px] ${eco ? "text-eco-teal" : "text-reflow-teal-deep"}`}>
        {value}
      </dd>
    </div>
  );
}
