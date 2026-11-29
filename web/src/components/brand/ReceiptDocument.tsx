import { Logo } from "@/components/brand/Logo";
import { co2, gbp, kwh, liters, when } from "@/lib/format";
import { cn } from "@/lib/utils";

export type ReceiptModel = {
  institution: string;
  documentId: string;
  issuedAt?: string | null;
  approver?: string | null;
  alertRef?: string | null;
  fromTo?: string | null;
  money?: number | null;
  kwh?: number | null;
  liters?: number | null;
  co2?: number | null;
  method: string;
  stamp: "Estimate" | "Issued" | "Pending";
  layerNote: string;
};

const STAMP: Record<ReceiptModel["stamp"], string> = {
  Estimate: "border-hairline text-muted",
  Issued: "border-clear text-clear",
  Pending: "border-watch text-watch",
};

export function ReceiptDocument({
  receipt,
  className,
}: {
  receipt: ReceiptModel;
  className?: string;
}) {
  const rows = [
    ["Money", gbp(receipt.money)],
    ["Electricity", kwh(receipt.kwh)],
    ["Water", liters(receipt.liters)],
    ["CO₂ / smoke", co2(receipt.co2)],
  ] as const;

  return (
    <article
      className={cn(
        "print-sheet lift rounded-2xl border border-hairline bg-paper p-6 text-ink sm:p-8",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <Logo variant="mark" className="h-8 w-8" />
        <p
          className={cn(
            "rounded-lg border px-2 py-1 text-xs font-semibold",
            STAMP[receipt.stamp],
          )}
        >
          {receipt.stamp}
        </p>
      </div>
      <h2 className="mt-6 text-2xl font-semibold tracking-[-0.015em] text-ink sm:text-[32px] sm:leading-[1.15]">
        Savings receipt
      </h2>
      <p className="mt-2 text-sm text-muted">{receipt.institution}</p>

      <dl className="mt-6 space-y-2 border-t border-hairline pt-4 text-sm">
        <Row label="Document" value={receipt.documentId} />
        <Row label="Issued" value={when(receipt.issuedAt)} />
        {receipt.approver ? <Row label="Approver" value={receipt.approver} /> : null}
        {receipt.alertRef ? <Row label="Alert" value={receipt.alertRef} /> : null}
        {receipt.fromTo ? <Row label="Decision" value={receipt.fromTo} /> : null}
      </dl>

      <dl className="mt-6 border-t border-hairline">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-4 border-b border-hairline py-4"
          >
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="num text-sm font-semibold text-saved">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-6 text-xs leading-[1.33] text-muted">{receipt.method}</p>
      <p className="mt-2 text-xs leading-[1.33] text-muted">{receipt.layerNote}</p>
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="num text-right font-semibold text-ink">{value}</dd>
    </div>
  );
}
