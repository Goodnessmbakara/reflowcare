"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { ReceiptDocument, type ReceiptModel } from "@/components/brand/ReceiptDocument";
import { DataFooter } from "@/components/DataFooter";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { formatSwapRoute } from "@/lib/snapshot-data";
import type { RescueResult } from "@/lib/types";

export default function ImpactPage() {
  const params = useParams<{ runId: string }>();
  const [data, setData] = useState<RescueResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!params.runId) return;
    api
      .getRescue(params.runId)
      .then(setData)
      .catch(() => setError("This estimate is no longer on the server. Run it again from the public page."));
  }, [params.runId]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const receipt: ReceiptModel | null = data
    ? {
        institution: data.country_name,
        documentId: `EST-${data.run_id}`,
        issuedAt: data.created_at,
        fromTo: data.swap_hint
          ? formatSwapRoute(data.swap_hint.donor, data.swap_hint.receiver)
          : null,
        money: data.gbp_rescued,
        kwh: data.kwh,
        liters: data.liters,
        co2: data.co2e_tonnes,
        stamp: "Estimate",
        method:
          "This is a savings estimate, not a hospital bill. Hospital leads approve the real move in the command center.",
        layerNote:
          "Based on public hospital performance data and published rates for bed days, power, water, and carbon.",
      }
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-hairline bg-paper">
        <div className="mx-auto flex h-16 max-w-[720px] items-center justify-between px-6">
          <Link href="/" aria-label="ReflowCare home">
            <Logo />
          </Link>
          <div className="no-print flex items-center gap-4">
            <button type="button" onClick={() => void copyLink()} className="text-sm font-semibold text-action">
              {copied ? "Copied" : "Copy link"}
            </button>
            <Button onClick={() => window.print()}>Print</Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[720px] flex-1 px-6 py-16">
        {!data && !error ? <p className="text-sm text-muted">Loading the estimate…</p> : null}
        {error ? (
          <div role="alert" className="rounded-2xl border border-health-red bg-paper p-6">
            <p className="text-sm text-health-red">{error}</p>
            <Button asChild className="mt-4" size="landing">
              <Link href="/#simulator">Estimate again</Link>
            </Button>
          </div>
        ) : null}
        {receipt ? <ReceiptDocument receipt={receipt} /> : null}
      </main>
      <DataFooter />
    </div>
  );
}
