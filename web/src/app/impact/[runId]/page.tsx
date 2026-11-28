"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Share2 } from "lucide-react";
import { api } from "@/lib/api";
import type { RescueResult } from "@/lib/types";
import { DataFooter } from "@/components/DataFooter";
import { SourceBadge } from "@/components/SourceBadge";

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
    <div className="flex min-h-screen flex-col bg-mist">
      <header className="border-b border-slate-200 bg-white px-3 py-2.5 sm:px-4 sm:py-3">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2 sm:gap-3">
          <Link href="/" className="shrink-0">
            <Image
              src="/brand/reflowcare-logo-full.svg"
              alt="ReflowCare"
              width={128}
              height={32}
              unoptimized
              className="h-7 w-auto sm:h-8"
            />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={copyShareLink}
              className="inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-reflow-teal hover:bg-mist"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-ok-green" />
                  <span className="sm:hidden">Copied</span>
                  <span className="hidden sm:inline">Copied link</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span className="sm:hidden">Share</span>
                  <span className="hidden sm:inline">Copy share link</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[36px] items-center whitespace-nowrap text-xs font-semibold text-reflow-teal hover:underline"
            >
              <span className="sm:hidden">PDF</span>
              <span className="hidden sm:inline">Print / Save PDF</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-8">
        {error && <p className="text-sm text-health-red">{error}</p>}
        {!data && !error && <p className="text-sm text-slate-500">Loading certificate…</p>}
        {data && (
          <article className="overflow-hidden rounded-lg border-2 border-reflow-teal bg-white shadow-sm">
            <Image
              src="/wf2/impact-card.jpg"
              alt="Impact card visual"
              width={864}
              height={1152}
              className="h-auto w-full border-b border-slate-100 object-cover"
            />
            <div className="space-y-4 p-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Autonomous Rescue Impact
                </p>
                <h1 className="text-xl font-semibold text-reflow-teal-deep">
                  {data.country_name}
                </h1>
                <p className="text-xs text-slate-500">Run {data.run_id}</p>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <Item label="Weeks cut" value={data.weeks_cut} />
                <Item label="Beds unlocked" value={data.beds_unlocked} />
                <Item label="£ rescued" value={`£${data.gbp_rescued.toLocaleString()}`} />
                <Item label="Kits rescued" value={data.kits_rescued} />
                <Item label="kWh" value={data.kwh.toLocaleString()} eco />
                <Item label="Water (L)" value={data.liters.toLocaleString()} eco />
                <Item label="Waste (kg)" value={data.waste_kg} eco />
                <Item label="CO₂e (t)" value={data.co2e_tonnes} eco />
              </dl>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <GradeItem
                  label="Capacity"
                  value={data.grades.capacity}
                  icon="/wf2/icon-capacity.svg"
                />
                <GradeItem
                  label="Supply risk"
                  value={data.grades.supply_waste_risk}
                  icon="/wf2/icon-supply.svg"
                />
                <GradeItem
                  label="Green Care"
                  value={`${data.grades.green_care}/100`}
                  icon="/wf2/icon-eco.svg"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <SourceBadge layer="L1" />
                <SourceBadge layer="L2" />
              </div>
              <Link
                href="/"
                className="block rounded-lg bg-reflow-teal py-2.5 text-center text-sm font-bold text-white"
              >
                New run
              </Link>
            </div>
          </article>
        )}
      </main>
      <DataFooter />
    </div>
  );
}

function Item({
  label,
  value,
  eco = false,
}: {
  label: string;
  value: string | number;
  eco?: boolean;
}) {
  return (
    <div className="rounded-md bg-mist px-3 py-2">
      <dt className="text-[10px] uppercase text-slate-500">{label}</dt>
      <dd className={`metric-num ${eco ? "text-eco-teal" : "text-reflow-teal"}`}>{value}</dd>
    </div>
  );
}

function GradeItem({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-2.5 text-center sm:flex-row sm:gap-2 sm:py-2 sm:text-left">
      <Image src={icon} alt="" width={24} height={24} unoptimized className="shrink-0" />
      <div className="min-w-0">
        <p className="truncate text-[10px] uppercase text-slate-500">{label}</p>
        <p className="metric-num text-sm text-reflow-teal-deep">{value}</p>
      </div>
    </div>
  );
}
