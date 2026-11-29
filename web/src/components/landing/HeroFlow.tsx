"use client";

import { BedDouble, Package, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChapterList, Stage, STEPS } from "@/components/landing/HowItWorks";
import { scrollToY } from "@/lib/scroll";
import { cn, prefersReducedMotion } from "@/lib/utils";

const PATIENTS = [0, 1, 2];
const KITS = [0, 1];
const FINAL = { beds: 14, kits: 500, co2: 98.1 };

function easeOut(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - x, 3);
}

function ramp(p: number, a: number, b: number) {
  return Math.min(1, Math.max(0, (p - a) / (b - a)));
}

type Pin = { start: number; end: number };

export function HeroFlow() {
  const rootRef = useRef<HTMLElement>(null);
  const pinRef = useRef<Pin | null>(null);
  const tokenRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [progress, setProgress] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [counts, setCounts] = useState({ beds: 0, kits: 0, co2: 0 });

  useEffect(() => {
    const place = (flow: number, settled: boolean) => {
      const along = (index: number, count: number, reverse: boolean) => {
        const local = settled ? (reverse ? 0.08 : 0.92) : (flow + index / count) % 1;
        return reverse ? 88 - local * 78 : 6 + local * 78;
      };
      PATIENTS.forEach((i) => {
        const el = tokenRefs.current[i];
        if (!el) return;
        el.style.left = `${along(i, PATIENTS.length, false)}%`;
        el.style.opacity = "1";
      });
      KITS.forEach((i) => {
        const el = tokenRefs.current[PATIENTS.length + i];
        if (!el) return;
        el.style.left = `${along(i, KITS.length, true)}%`;
        el.style.opacity = "1";
      });
    };

    const onJump = (event: Event) => {
      const which = (event as CustomEvent<string>).detail;
      if (which === "simulator") {
        const node = document.getElementById("simulator");
        if (node) scrollToY(node);
        return;
      }
      const pin = pinRef.current;
      if (pin) {
        scrollToY(pin.start + (pin.end - pin.start) * 0.22);
        return;
      }
      const chapters = document.getElementById("chapters");
      if (chapters) scrollToY(chapters);
    };
    window.addEventListener("reflow:jump", onJump);

    let frame = 0;
    let cancelled = false;
    let revert: (() => void) | undefined;

    if (prefersReducedMotion()) {
      setReduced(true);
      setCounts(FINAL);
      place(1, true);
      return () => window.removeEventListener("reflow:jump", onJump);
    }

    const countStart = performance.now();
    const count = (now: number) => {
      const t = easeOut(Math.min(1, (now - countStart) / 1200));
      setCounts({
        beds: Math.round(FINAL.beds * t),
        kits: Math.round(FINAL.kits * t),
        co2: Math.round(FINAL.co2 * t * 10) / 10,
      });
      if (t < 1) frame = requestAnimationFrame(count);
    };
    frame = requestAnimationFrame(count);

    const loopStart = performance.now();
    let flowFrame = 0;
    const loop = (now: number) => {
      place(((now - loopStart) % 5200) / 5200, false);
      flowFrame = requestAnimationFrame(loop);
    };
    flowFrame = requestAnimationFrame(loop);

    (async () => {
      const gsapMod = await import("gsap");
      const st = await import("gsap/ScrollTrigger");
      if (cancelled || !rootRef.current) return;
      const gsap = gsapMod.default;
      gsap.registerPlugin(st.ScrollTrigger);
      const ctx = gsap.context(() => {
        const trigger = st.ScrollTrigger.create({
          trigger: rootRef.current,
          start: "top top",
          end: "+=300%",
          pin: true,
          scrub: 0.4,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            setProgress(self.progress);
            window.dispatchEvent(new CustomEvent("reflow:story", { detail: self.progress }));
          },
        });
        pinRef.current = { start: trigger.start, end: trigger.end };
        if (window.location.hash === "#how") {
          scrollToY(trigger.start + (trigger.end - trigger.start) * 0.22, true);
        }
      }, rootRef);
      revert = () => ctx.revert();
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(flowFrame);
      pinRef.current = null;
      revert?.();
      window.removeEventListener("reflow:jump", onJump);
    };
  }, []);

  const heroIn = reduced ? 1 : 1 - ramp(progress, 0.1, 0.16);
  const chapterIn = reduced ? 0 : ramp(progress, 0.1, 0.16);
  const diagramIn = reduced ? 1 : 1 - ramp(progress, 0.36, 0.46);
  const moveIn = reduced ? 0 : ramp(progress, 0.38, 0.48) * (1 - ramp(progress, 0.52, 0.62));
  const rescueIn = reduced ? 0 : ramp(progress, 0.54, 0.64) * (1 - ramp(progress, 0.68, 0.78));
  const proveIn = reduced ? 0 : ramp(progress, 0.7, 0.82);
  const step = progress < 0.42 ? 0 : progress < 0.56 ? 1 : progress < 0.72 ? 2 : 3;
  const handoff = easeOut(chapterIn);

  return (
    <>
      <section
        ref={rootRef}
        id={reduced ? "story" : "how"}
        data-screen="hero"
        className="relative h-svh overflow-hidden bg-canvas"
      >
        <div
          className="flex h-full flex-col px-4 pt-16 sm:px-6"
          style={{ transform: `translateY(${-ramp(progress, 0.9, 1) * 32}px)` }}
        >
          <div className="mx-auto grid min-h-0 w-full max-w-[1120px] flex-1 grid-rows-[auto_minmax(220px,1fr)] items-center gap-6 lg:grid-cols-2 lg:grid-rows-1 lg:gap-16">
            <div className="relative min-h-[148px]">
              <div
                style={{ opacity: heroIn, transform: `translateY(${(1 - heroIn) * -16}px)` }}
                className={heroIn < 0.4 ? "pointer-events-none" : undefined}
                aria-hidden={heroIn < 0.2}
              >
                <h1 className="max-w-[14ch] text-[32px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink min-[735px]:text-[40px] min-[1069px]:text-[56px]">
                  Move patients. Rescue the medicine.
                </h1>
                <p className="mt-6 max-w-md text-base text-muted">
                  An overloaded hospital sends waiting patients to a sister site with empty beds, and
                  brings back medicine before it expires.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-6">
                  <Button asChild size="landing">
                    <a
                      href="#simulator"
                      onClick={(event) => {
                        event.preventDefault();
                        window.dispatchEvent(new CustomEvent("reflow:jump", { detail: "simulator" }));
                      }}
                    >
                      See what your country could save
                    </a>
                  </Button>
                  <a
                    href="#how"
                    onClick={(event) => {
                      event.preventDefault();
                      window.dispatchEvent(new CustomEvent("reflow:jump", { detail: "how" }));
                    }}
                    className="text-sm font-semibold text-action"
                  >
                    How it works
                  </a>
                </div>
              </div>

              <div
                style={{ opacity: chapterIn, transform: `translateY(${(1 - handoff) * 16}px)` }}
                className={cn("absolute inset-0", chapterIn < 0.4 && "pointer-events-none")}
                aria-hidden={chapterIn < 0.2}
              >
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
                        {active ? (
                          <p className="mt-2 hidden max-w-xs text-sm text-muted lg:block">{item.line}</p>
                        ) : null}
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>

            <div className="relative h-[320px] w-full sm:h-[380px] lg:h-full">
              <div
                className="absolute inset-0"
                style={{ opacity: diagramIn }}
                aria-hidden={diagramIn < 0.15}
              >
                <HospitalDiagram tokenRefs={tokenRefs} />
              </div>
              <Scene show={moveIn}>
                <Stage index={1} />
              </Scene>
              <Scene show={rescueIn}>
                <Stage index={2} />
              </Scene>
              <Scene show={proveIn}>
                <Stage index={3} compact />
              </Scene>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[1120px] shrink-0 pb-6 pt-4">
            <div>
              <div className="relative h-16">
                <div
                  className="absolute inset-0 grid grid-cols-3 gap-4"
                  style={{ opacity: heroIn }}
                  aria-hidden={heroIn < 0.2}
                >
                  <Stat value={String(counts.beds)} label="beds freed" layer="L1" />
                  <Stat value={String(counts.kits)} label="kits rescued" layer="L1" />
                  <Stat value={`${counts.co2.toFixed(1)} t`} label="CO₂ saved" layer="L2" />
                </div>
                <p
                  className="absolute inset-0 flex items-center text-sm text-muted"
                  style={{ opacity: chapterIn }}
                  aria-hidden={chapterIn < 0.2}
                >
                  {STEPS[step].line}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-hairline pt-4">
                <ol className="flex gap-4">
                  {STEPS.map((item, index) => (
                    <li
                      key={item.id}
                      className={cn(
                        "text-xs font-semibold",
                        !reduced && progress > 0.12 && index === step ? "text-reflow-teal" : "text-muted",
                      )}
                    >
                      {item.name}
                    </li>
                  ))}
                </ol>
                <p className="text-xs text-muted" style={{ opacity: heroIn }}>
                  L1/L2 illustration, not a bill · 10Alytics Global Hackathon 2026 · UN SDG 12
                </p>
                {chapterIn > 0.45 ? (
                  <a href="/app/moves" className="text-sm font-semibold text-action sm:ml-auto">
                    Open a sample decision
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>
      {reduced ? (
        <section id="chapters" className="relative z-10 -mt-8 bg-canvas">
          <ChapterList />
        </section>
      ) : null}
    </>
  );
}

function Scene({ show, children }: { show: number; children: React.ReactNode }) {
  return (
    <div
      className={cn("absolute inset-0", show < 0.4 && "pointer-events-none")}
      style={{ opacity: show, transform: `translateY(${(1 - Math.min(1, show)) * 16}px)` }}
      aria-hidden={show < 0.4}
    >
      {children}
    </div>
  );
}

function Stat({ value, label, layer }: { value: string; label: string; layer: "L1" | "L2" }) {
  return (
    <p className="min-w-0">
      <span className="num block truncate text-xl font-semibold tracking-[-0.01em] text-saved">{value}</span>
      <span className="mt-1 block truncate text-xs text-muted">
        {label} · {layer}
      </span>
    </p>
  );
}

function HospitalDiagram({
  tokenRefs,
}: {
  tokenRefs: React.MutableRefObject<(HTMLSpanElement | null)[]>;
}) {
  return (
    <div className="flex h-auto flex-col rounded-2xl border border-hairline bg-paper p-4 sm:p-6 lg:h-full">
      <div className="grid grid-cols-2 gap-4 lg:min-h-0 lg:flex-1">
        <div className="flex flex-col rounded-2xl bg-amber-wash p-4 lg:h-full">
          <p className="text-xs font-semibold text-watch">Overloaded</p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.01em] text-ink">City General</p>
          <p className="mt-2 text-xs text-muted">Wait cliff · 19 weeks</p>
          <p className="mt-auto hidden pt-4 text-sm text-ink sm:block">14 patients waiting</p>
        </div>
        <div className="flex flex-col rounded-2xl bg-green-wash p-4 lg:h-full">
          <p className="text-xs font-semibold text-clear">Spare capacity</p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.01em] text-ink">St. Mary&apos;s</p>
          <p className="mt-2 text-xs text-muted">18 open beds · kits expire in 18 days</p>
          <div className="mt-auto hidden max-w-[200px] grid-cols-4 gap-2 pt-4 sm:grid">
            {Array.from({ length: 4 }).map((_, i) => (
              <span
                key={i}
                className="flex h-8 items-center justify-center rounded-lg border border-hairline bg-paper text-muted sm:h-10"
              >
                <BedDouble size={16} strokeWidth={1.75} aria-hidden />
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="relative mt-4 h-16 shrink-0">
        <div className="absolute inset-x-0 top-3 h-px bg-hairline" aria-hidden />
        <div className="absolute inset-x-0 top-11 h-px bg-hairline" aria-hidden />
        {PATIENTS.map((i) => (
          <span
            key={`p-${i}`}
            ref={(node) => {
              tokenRefs.current[i] = node;
            }}
            className="absolute top-0 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-lg border border-hairline bg-paper text-ink"
            style={{ left: "8%" }}
            title="Patient"
          >
            <User size={16} strokeWidth={1.75} aria-hidden />
          </span>
        ))}
        {KITS.map((i) => (
          <span
            key={`k-${i}`}
            ref={(node) => {
              tokenRefs.current[PATIENTS.length + i] = node;
            }}
            className="absolute top-8 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-lg border border-hairline bg-paper text-ink"
            style={{ left: "80%" }}
            title="Kit"
          >
            <Package size={16} strokeWidth={1.75} aria-hidden />
          </span>
        ))}
      </div>
      <div className="mt-2 flex gap-4 text-xs text-muted">
        <span className="inline-flex items-center gap-2">
          <User size={16} strokeWidth={1.75} aria-hidden /> Patient
        </span>
        <span className="inline-flex items-center gap-2">
          <Package size={16} strokeWidth={1.75} aria-hidden /> Kit
        </span>
      </div>
    </div>
  );
}
