"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChapterList, Stage, STEPS } from "@/components/landing/HowItWorks";
import { scrollToY } from "@/lib/scroll";
import { cn, prefersReducedMotion } from "@/lib/utils";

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
  const [progress, setProgress] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [counts, setCounts] = useState({ beds: 0, kits: 0, co2: 0 });

  useEffect(() => {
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
          <div className="mx-auto grid w-full max-w-[1120px] flex-1 content-center items-center gap-8 lg:grid-cols-2 lg:gap-16">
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

            <div className="relative mx-auto h-[200px] w-full max-w-[420px] sm:h-[320px] lg:h-[360px] lg:max-w-[480px]">
              <div
                className="absolute inset-0"
                style={{
                  opacity: diagramIn,
                  transform: `scale(${0.96 + diagramIn * 0.04})`,
                }}
                aria-hidden={diagramIn < 0.15}
              >
                <HeroPills />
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

          <div className="mx-auto w-full max-w-[1120px] shrink-0 pb-3 pt-2 sm:pb-6 sm:pt-4">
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
      className={cn("absolute inset-0 overflow-hidden", show < 0.4 && "pointer-events-none")}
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

/** Diagonal photo capsules from 7a729da. Same pill shape, current palette, no shadow. */
function HeroPills() {
  return (
    <div className="relative h-full w-full">
      <div
        aria-hidden
        className="pointer-events-none absolute right-4 top-2 h-16 w-8 -rotate-45 rounded-full bg-teal-wash sm:right-6 sm:top-3 sm:h-24 sm:w-12"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-3 left-6 h-16 w-8 -rotate-45 rounded-full border border-hairline sm:bottom-4 sm:left-8 sm:h-24 sm:w-12"
      />
      <div className="absolute left-6 top-1 h-40 w-24 -rotate-45 overflow-hidden rounded-full ring-4 ring-paper sm:left-10 sm:h-56 sm:w-36 lg:left-8 lg:h-[240px] lg:w-[148px]">
        <Image
          src="/wf2/photos/hero-ward.jpg"
          alt="Clinicians at an acute hospital ward station"
          fill
          priority
          sizes="(max-width: 640px) 160px, 240px"
          className="rotate-45 scale-[1.45] object-cover object-top"
        />
      </div>
      <div className="absolute bottom-1 right-5 h-36 w-24 -rotate-45 overflow-hidden rounded-full ring-4 ring-paper sm:right-6 sm:h-48 sm:w-32 lg:h-[208px] lg:w-[132px]">
        <Image
          src="/wf2/photos/hero-pharmacy.jpg"
          alt="A pharmacist inspecting sterile medication trays"
          fill
          sizes="(max-width: 640px) 140px, 200px"
          className="rotate-45 scale-[1.45] object-cover object-top"
        />
      </div>
    </div>
  );
}
