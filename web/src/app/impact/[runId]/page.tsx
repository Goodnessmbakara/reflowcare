"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { RescueResult } from "@/lib/types";
import { DataFooter } from "@/components/DataFooter";
import { SourceBadge } from "@/components/SourceBadge";

export default function ImpactCardPage() {
  const params = useParams<{ runId: string }>();
  const [data, setData] = useState<RescueResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params.runId) return;
    api
      .getRescue(params.runId)
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Not found"));
  }, [params.runId]);

  return (
    <div className="flex min-h-screen flex-col bg-mist">
      <header className="border-b border-slate-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <Link href="/">
            <Image src="/brand/reflowcare-mark.svg" alt="ReflowCare" width={32} height={32} unoptimized />
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="text-xs font-semibold text-reflow-teal"
          >
            Print / Save PDF
          </button>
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
                <h1 className="text-xl font-extrabold text-reflow-teal-deep">
                  {data.country_name}
                </h1>
                <p className="text-xs text-slate-500">Run {data.run_id}</p>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <Item label="Weeks cut" value={data.weeks_cut} />
                <Item label="Beds unlocked" value={data.beds_unlocked} />
                <Item label="£ rescued" value={`£${data.gbp_rescued.toLocaleString()}`} />
                <Item label="Kits rescued" value={data.kits_rescued} />
                <Item label="kWh" value={data.kwh.toLocaleString()} />
                <Item label="Water (L)" value={data.liters.toLocaleString()} />
                <Item label="Waste (kg)" value={data.waste_kg} />
                <Item label="CO₂e (t)" value={data.co2e_tonnes} />
              </dl>
              <div className="flex flex-wrap gap-2">
                <SourceBadge layer="L1" />
                <SourceBadge layer="L2" />
              </div>
              <div className="flex gap-2">
                <Link
                  href="/vote"
                  className="flex-1 rounded-lg bg-reflow-teal py-2.5 text-center text-sm font-bold text-white"
                >
                  Vote 1,000 points
                </Link>
                <Link
                  href="/"
                  className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600"
                >
                  New run
                </Link>
              </div>
            </div>
          </article>
        )}
      </main>
      <DataFooter />
    </div>
  );
}

function Item({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-md bg-mist px-3 py-2">
      <dt className="text-[10px] uppercase text-slate-500">{label}</dt>
      <dd className="metric-num text-reflow-teal">{value}</dd>
    </div>
  );
}
