"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { ListRow } from "@/components/ui";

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
        if (active)
          setBoard({
            iso3: "GBR",
            country_name: "United Kingdom",
            clinical_pools: FALLBACK_POOLS,
          });
      });
    return () => {
      active = false;
    };
  }, []);

  const pools = board?.clinical_pools?.length ? board.clinical_pools : FALLBACK_POOLS;

  return (
    <section
      id="supply-radar"
      className="scroll-mt-24 border-t border-[var(--hairline)] bg-mist/40 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="section-label">Supply radar</p>
        <h2 className="mt-2 max-w-2xl font-display text-3xl font-semibold tracking-[-0.03em] text-reflow-teal-deep sm:text-4xl">
          Four pools tied to vacancy and burnout
        </h2>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-slate-500">
          Preview for {board?.country_name || "United Kingdom"}. Full matchmaker and PO blocker live
          in Supply Exchange.
        </p>

        <div className="mt-10 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
          {pools.map((pool) => (
            <ListRow
              key={pool.id}
              href="/app/supply"
              title={pool.name}
              description={`${pool.driver} · ${pool.risk}`}
              meta={
                <span className="text-[13px] font-medium text-slate-400">
                  {pool.units_at_risk.toLocaleString("en-GB")} units · £
                  {pool.est_gbp_value.toLocaleString("en-GB")}
                </span>
              }
            />
          ))}
        </div>

        {board?.match?.donor && board?.match?.receiver && (
          <p className="mt-5 text-[13px] text-slate-500">
            Suggested swap: {board.match.donor} → {board.match.receiver}
          </p>
        )}

        <Link
          href="/app/supply"
          className="mt-8 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-reflow-teal hover:opacity-80"
        >
          Open Supply Exchange
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
