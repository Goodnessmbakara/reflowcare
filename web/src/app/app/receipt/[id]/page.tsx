"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ReceiptDocument, type ReceiptModel } from "@/components/brand/ReceiptDocument";
import { ErrorBlock, LoadingBlock, PageHeader } from "@/components/brand/PageStates";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { ROLE_LABELS, type Role } from "@/lib/types";

export default function ReceiptDetailPage() {
  const params = useParams<{ id: string }>();
  const [receipt, setReceipt] = useState<ReceiptModel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params.id) return;
    api
      .receipt(params.id)
      .then((data) => {
        const row = data as Record<string, unknown>;
        const role = row.issued_by_role as Role | undefined;
        setReceipt({
          institution: `${String(row.country_name || row.iso3 || "Hospital")}`,
          documentId: `RC-${String(row.id || params.id)}`,
          issuedAt: String(row.created_at || ""),
          approver: role ? ROLE_LABELS[role] : undefined,
          alertRef: row.mode ? `Run · ${String(row.mode)}` : undefined,
          money: Number(row.gbp_rescued ?? 0),
          kwh: Number(row.kwh ?? 0),
          liters: Number(row.liters ?? 0),
          co2: Number(row.co2e_tonnes ?? 0),
          stamp: row.mode === "synthetic" ? "Estimate" : "Issued",
          method: "A savings record for the decision that was approved.",
          layerNote:
            "Money uses published hospital unit costs. Power, water, and carbon use the editable factors in Unit costs.",
        });
        setError(null);
      })
      .catch(() => setError("This receipt did not load."))
      .finally(() => setLoading(false));
  }, [params.id]);

  return (
    <div className="mx-auto max-w-[720px]">
      <div className="no-print">
        <PageHeader
          title="Receipt"
          lede="One page for the money, electricity, water, and carbon kept by this decision."
        />
      </div>
      {loading ? <LoadingBlock label="Loading the receipt…" /> : null}
      {error ? <ErrorBlock message={error} onRetry={() => window.location.reload()} /> : null}
      {receipt ? <ReceiptDocument receipt={receipt} /> : null}
      <div className="no-print mt-6 flex flex-wrap items-center gap-4">
        <Button onClick={() => window.print()}>Print receipt</Button>
        <a className="text-base font-semibold text-action" href={`/api/receipt/${params.id}/markdown`}>
          Export markdown
        </a>
        <Link href="/app/receipts" className="text-base text-muted">
          All receipts
        </Link>
      </div>
    </div>
  );
}
