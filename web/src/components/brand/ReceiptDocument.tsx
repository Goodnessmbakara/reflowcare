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
        "print-sheet lift rounded-2xl border border-hairline bg-paper p-4 text-ink sm:p-5",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <Logo variant="mark" className="h-7 w-7" />
        <p
          className={cn(
            "rounded-md border px-1.5 py-0.5 text-sm font-semibold",
            STAMP[receipt.stamp],
          )}
        >
          {receipt.stamp}
        </p>
      </div>
      <h2 className="mt-3 text-xl font-semibold tracking-[-0.015em] text-ink sm:text-2xl sm:leading-[1.2]">
        Savings receipt
      </h2>
      <p className="mt-1 text-base text-muted">{receipt.institution}</p>

      <dl className="mt-3 space-y-1 border-t border-hairline pt-3 text-base">
        <Row label="Document" value={receipt.documentId} />
        <Row label="Issued" value={when(receipt.issuedAt)} />
        {receipt.approver ? <Row label="Approver" value={receipt.approver} /> : null}
        {receipt.alertRef ? <Row label="Alert" value={receipt.alertRef} /> : null}
        {receipt.fromTo ? <Row label="Move patients" value={receipt.fromTo} /> : null}
      </dl>

      <dl className="mt-3 border-t border-hairline">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-4 border-b border-hairline py-2"
          >
            <dt className="text-base text-muted">{label}</dt>
            <dd className="num text-base font-semibold text-saved">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-3 text-base leading-relaxed text-muted">{receipt.method}</p>
      <p className="mt-1 text-base leading-relaxed text-muted">{receipt.layerNote}</p>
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
