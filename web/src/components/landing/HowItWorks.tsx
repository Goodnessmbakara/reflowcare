"use client";

import { DecisionCard } from "@/components/brand/DecisionCard";
import { Logo } from "@/components/brand/Logo";
import { ReceiptDocument } from "@/components/brand/ReceiptDocument";
import { co2, gbp, kwh, liters } from "@/lib/format";

export const STEPS = [
  {
    id: "spot",
    name: "Spot",
    line: "See the wait cliff and the burnout that shows up two quarters later.",
  },
  {
    id: "move",
    name: "Move",
    line: "Send waiting patients to the sister hospital that still has beds.",
  },
  {
    id: "rescue",
    name: "Rescue",
    line: "Move near-expiry kits to the busy ward and stop the extra order.",
  },
  {
    id: "prove",
    name: "Prove",
    line: "Count the money, electricity, water, and smoke, then issue the receipt.",
  },
] as const;

const SAMPLE_RECEIPT = {
  institution: "United Kingdom · sample trust",
  documentId: "RC-SAMPLE",
  issuedAt: "2026-11-29T12:00:00.000Z",
  approver: "Director of Nursing",
  alertRef: "n8n · paired move",
  fromTo: "City General → St. Mary's",
  money: 2235938,
  kwh: 68680,
  liters: 686800,
  co2: 98.11,
  stamp: "Issued" as const,
  method:
    "Sample certificate. Bed-days use the King’s Fund £562 rate. Electricity, water, and CO₂ use the published L2 factors.",
  layerNote:
    "L1: synthetic Track 1 performance, 2018–2024. L2: King’s Fund, NPA, and eco factors. Not a blended unlabeled total.",
};

export function Stage({ index, compact = false }: { index: number; compact?: boolean }) {
  if (index === 0) {
    return (
      <div className="rounded-2xl border border-hairline bg-paper p-6">
        <p className="text-xs font-semibold text-watch">Watch</p>
        <h3 className="mt-4 text-xl font-semibold tracking-[-0.01em] text-ink">
          City General hits a wait cliff
        </h3>
        <p className="mt-4 text-base text-ink">
          Elective wait is 19.3 weeks. Nurse burnout is 71 and still climbing. The watchdog calls
          this two quarters before the emergency department drops.
        </p>
        <p className="mt-6 text-xs text-muted">
          L1 synthetic 2024 sample. Vacancy and burnout move together (r = +0.58). Not a live ward
          feed.
        </p>
      </div>
    );
  }
  if (index === 1) {
    return (
      <DecisionCard
        className="rounded-2xl"
        decision={{
          id: "sample-move",
          type: "Patient move",
          tone: "watch",
          from: "City General",
          to: "St. Mary's",
          fromCaption: "19.3 week wait",
          toCaption: "18 open beds",
          why: "Wait cliff on the busy site. Burnout is 71. The sister site can take 14 patients without a new wing.",
          savings: { money: 1612378, kwh: 68680, liters: 686800, co2: 98.1 },
        }}
      />
    );
  }
  if (index === 2) {
    return (
      <DecisionCard
        className="rounded-2xl"
        decision={{
          id: "sample-rescue",
          type: "Medicine rescue",
          tone: "watch",
          from: "St. Mary's pharmacy",
          to: "City General theatres",
          fromCaption: "kits expire in 18 days",
          toCaption: "busy ward",
          why: "Theatre throughput slowed, so kits will expire on the quiet shelf. A purchase order for 500 kits is blocked.",
          savings: { money: 216000, kwh: 0, liters: 0, co2: 0.29 },
        }}
      />
    );
  }
  if (compact) return <CompactReceipt />;
  return <ReceiptDocument receipt={SAMPLE_RECEIPT} />;
}

function CompactReceipt() {
  const rows = [
    ["Money", gbp(SAMPLE_RECEIPT.money)],
    ["Electricity", kwh(SAMPLE_RECEIPT.kwh)],
    ["Water", liters(SAMPLE_RECEIPT.liters)],
    ["CO₂ / smoke", co2(SAMPLE_RECEIPT.co2)],
  ] as const;
  return (
    <article className="rounded-2xl border border-hairline bg-paper p-6">
      <div className="flex items-start justify-between gap-4">
        <Logo variant="mark" className="h-8 w-8" />
        <p className="rounded-lg border border-clear px-2 py-1 text-xs font-semibold text-clear">
          Issued
        </p>
      </div>
      <h3 className="mt-4 text-xl font-semibold tracking-[-0.01em] text-ink">Savings receipt</h3>
      <p className="mt-2 text-sm text-muted">{SAMPLE_RECEIPT.institution}</p>
      <dl className="mt-4">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-4 border-b border-hairline py-2"
          >
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="num text-sm font-semibold text-saved">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs text-muted">
        L1 synthetic move. L2 unit costs. Sample certificate, not a bill.
      </p>
    </article>
  );
}

/** Static chapters when motion is reduced. No pin, no blank spacer. */
export function ChapterList() {
  return (
    <div className="mx-auto max-w-[1120px] space-y-8 px-4 pb-10 pt-4 sm:px-6 lg:space-y-16 lg:py-16">
      <h2 className="scroll-mt-20 text-2xl font-semibold tracking-[-0.015em] text-ink sm:text-[32px] sm:leading-[1.15]">
        How it works
      </h2>
      {STEPS.map((item, index) => (
        <div key={item.id} id={item.id} className="grid scroll-mt-20 items-start gap-4 lg:grid-cols-[240px_1fr] lg:gap-8">
          <div>
            <p className="text-xl font-semibold tracking-[-0.01em] text-reflow-teal">{item.name}</p>
            <p className="mt-2 text-base text-muted">{item.line}</p>
          </div>
          <Stage index={index} />
        </div>
      ))}
      <p className="text-sm">
        <a href="/app/moves" className="font-semibold text-action">
          Open a sample decision
        </a>
      </p>
    </div>
  );
}
