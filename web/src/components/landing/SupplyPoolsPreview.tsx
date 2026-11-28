"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, PackageSearch } from "lucide-react";
import { api } from "@/lib/api";
import { SourceBadge } from "@/components/SourceBadge";

type Pool = {
  id: string;
  name: string;
  status: string;
  risk: string;
  units_at_risk: number;
  est_gbp_value: number;
  driver: string;
};

type SupplyBoard = {
  iso3?: string;
  country_name?: string;
  clinical_pools?: Pool[];
  match?: { donor?: string; receiver?: string };
};

const FALLBACK_POOLS: Pool[] = [
  {
    id: "elective_surgical_kits",
    name: "Elective Surgical Procedure Kits",
    status: "surplus",
    risk: "Expiry <60d",
    units_at_risk: 180,
    est_gbp_value: 97200,
    driver: "Theatre slowdown from vacancy & burnout",
  },
  {
    id: "acute_ward_pharma",
    name: "Acute Ward Pharmaceuticals & IV Antibiotics",
    status: "surplus",
    risk: "Expiry <60d",
    units_at_risk: 140,
    est_gbp_value: 20300,
    driver: "Acute ward throughput lag",
  },
  {
    id: "ed_trauma_consumables",
    name: "ED Trauma & Triage Consumables",
    status: "shortage",
    risk: "Surge demand",
    units_at_risk: 95,
    est_gbp_value: 9025,
    driver: "High-ED-load systems drawing below buffer",
  },
  {
    id: "sterile_ppe_dressings",
    name: "Sterile PPE & Wound Dressings",
    status: "surplus",
    risk: "Expiry <45d",
    units_at_risk: 220,
    est_gbp_value: 9240,
    driver: "Fixed-schedule orders outpacing discharge velocity",
  },
];

export function SupplyPoolsPreview() {
  const [board, setBoard] = useState<SupplyBoard | null>(null);

  useEffect(() => {
    let active = true;
    api
      .supply("GBR")
      .then((raw) => {
        if (active) setBoard(raw as SupplyBoard);
      })
      .catch(() => {
        if (active) setBoard({ iso3: "GBR", country_name: "United Kingdom", clinical_pools: FALLBACK_POOLS });
      });
    return () => {
      active = false;
    };
  }, []);

  const pools = board?.clinical_pools?.length ? board.clinical_pools : FALLBACK_POOLS;

  return (
    <section
      id="supply-radar"
      className="scroll-mt-24 w-full border-b border-slate-200 bg-white py-14 sm:py-20"
    >
      <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="eyebrow inline-flex items-center gap-1.5 text-eco-teal">
              <PackageSearch className="h-3.5 w-3.5" />
              Clinical Supply Pools · &lt;60d Expiry Radar
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal-deep sm:text-3xl">
              Four pools tied to vacancy &amp; burnout slowdown
            </h2>
            <p className="mt-2.5 text-[15px] leading-[1.55] text-slate-600">
              Preview for {board?.country_name || "United Kingdom"} (
              <span className="font-mono text-sm text-reflow-teal-deep">
                {board?.iso3 || "GBR"}
              </span>
              ). Full matchmaker, FHIR-shaped transfer preview, and PO blocker live in Supply
              Exchange.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <SourceBadge layer="L1" />
            <SourceBadge layer="L2" />
          </div>
        </div>

        {/* Flush 4-column architectural grid */}
        <div className="mt-8 grid divide-y divide-slate-200 border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {pools.map((pool, idx) => {
            const hot = /expir|surge/i.test(pool.risk);
            return (
              <div
                key={pool.id}
                className={`p-5 lg:p-6 ${
                  idx >= 2 ? "sm:border-t sm:border-slate-200 lg:border-t-0" : ""
                } ${idx % 2 === 1 ? "sm:border-l sm:border-slate-200 lg:border-l-0" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-base font-bold tracking-[-0.02em] leading-snug text-reflow-teal-deep">
                    {pool.name}
                  </h3>
                  <span
                    className={`shrink-0 border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                      hot
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : "border-slate-200 bg-mist text-slate-500"
                    }`}
                  >
                    {pool.risk}
                  </span>
                </div>
                <p className="metric-num mt-4 text-2xl text-reflow-teal">
                  {pool.units_at_risk.toLocaleString("en-GB")}
                  <span className="ml-1.5 font-sans text-xs font-medium text-slate-400">units</span>
                </p>
                <p className="mt-1 font-mono text-xs font-medium text-slate-600 tabular-nums">
                  £{pool.est_gbp_value.toLocaleString("en-GB")} at risk · {pool.status}
                </p>
                <p className="mt-3 text-[13px] leading-[1.55] text-slate-500">{pool.driver}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          {board?.match?.donor && board?.match?.receiver ? (
            <p className="font-mono text-xs text-slate-600 tabular-nums">
              Suggested swap lane:{" "}
              <span className="font-semibold text-reflow-teal-deep">
                {board.match.donor} → {board.match.receiver}
              </span>
            </p>
          ) : (
            <span />
          )}

          <Link
            href="/app/supply"
            className="inline-flex min-h-[44px] items-center gap-2 border border-reflow-teal/40 bg-white px-5 py-2.5 text-[15px] font-medium text-reflow-teal transition-colors hover:bg-mist"
          >
            Open Supply Exchange
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
