"use client";

import { useEffect, useRef, useState } from "react";
import { DecisionCard } from "@/components/brand/DecisionCard";
import { ReceiptDocument } from "@/components/brand/ReceiptDocument";
import { prefersReducedMotion } from "@/lib/utils";
import { cn } from "@/lib/utils";

const STEPS = [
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

export function HowItWorks() {
  const sectionRef = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setReduced(true);
      return;
    }
    let ctx: { revert: () => void } | undefined;
    let cancelled = false;
    (async () => {
      const gsapMod = await import("gsap");
      const st = await import("gsap/ScrollTrigger");
      if (cancelled || !sectionRef.current) return;
      const gsap = gsapMod.default;
      gsap.registerPlugin(st.ScrollTrigger);
      ctx = gsap.context(() => {
        st.ScrollTrigger.create({
          trigger: sectionRef.current,
          start: "top 64px",
          end: "bottom bottom",
          scrub: 0.35,
          onUpdate: (self) => {
            const next = Math.min(3, Math.floor(self.progress * 0.999 * 4));
            setStep(next);
          },
        });
      }, sectionRef);
    })();
    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, []);

  if (reduced) {
    return (
      <section id="how" data-screen="how" className="border-t border-hairline bg-canvas">
        <div className="mx-auto max-w-[1120px] space-y-16 px-6 py-24">
          <h2 className="text-2xl font-semibold tracking-[-0.015em] text-ink sm:text-[32px] sm:leading-[1.15]">
            How it works
          </h2>
          {STEPS.map((item, index) => (
            <div key={item.id} className="grid gap-8 lg:grid-cols-[240px_1fr]">
              <div>
                <p className="text-xl font-semibold tracking-[-0.01em] text-ink">{item.name}</p>
                <p className="mt-2 text-base text-muted">{item.line}</p>
              </div>
              <Stage index={index} />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      id="how"
      data-screen="how"
      className="h-[280vh] border-t border-hairline bg-canvas"
    >
      <div className="sticky top-16 flex min-h-[calc(100vh-64px)] items-center">
      <div className="mx-auto grid w-full max-w-[1120px] gap-8 px-6 lg:grid-cols-[240px_1fr]">
        <div>
          <p className="text-xs text-muted">How it works</p>
          <ol className="mt-6 flex gap-4 overflow-x-auto lg:flex-col lg:gap-2">
            {STEPS.map((item, index) => {
              const active = index === step;
              return (
                <li key={item.id}>
                  <p
                    className={cn(
                      "text-xl font-semibold tracking-[-0.01em]",
                      active ? "text-reflow-teal" : "text-muted",
                    )}
                  >
                    {item.name}
                  </p>
                  {active ? <p className="mt-2 hidden text-sm text-muted lg:block">{item.line}</p> : null}
                </li>
              );
            })}
          </ol>
        </div>
        <div className="min-h-[420px]">
          <p className="mb-6 text-base text-muted lg:hidden">{STEPS[step].line}</p>
          <Stage index={step} />
          <p className="mt-6 text-sm">
            <a href="/app/moves" className="font-semibold text-action">
              Open a sample decision
            </a>
          </p>
        </div>
      </div>
      </div>
    </section>
  );
}

function Stage({ index }: { index: number }) {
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
  return (
    <ReceiptDocument
      receipt={{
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
        stamp: "Issued",
        method: "Sample certificate. Bed-days use the King’s Fund £562 rate. Electricity, water, and CO₂ use the published L2 factors.",
        layerNote:
          "L1: synthetic Track 1 performance, 2018–2024. L2: King’s Fund, NPA, and eco factors. Not a blended unlabeled total.",
      }}
    />
  );
}
