"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { ChapterList, Stage, STEPS } from "@/components/landing/HowItWorks";
import { scrollToY } from "@/lib/scroll";
import { prefersReducedMotion, usesPinnedStory } from "@/lib/utils";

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
  const shellRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const chapterRef = useRef<HTMLDivElement>(null);
  const pillsRef = useRef<HTMLDivElement>(null);
  const moveRef = useRef<HTMLDivElement>(null);
  const rescueRef = useRef<HTMLDivElement>(null);
  const proveRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLParagraphElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const sampleRef = useRef<HTMLAnchorElement>(null);
  const railRefs = useRef<Array<HTMLElement | null>>([]);
  const nameRefs = useRef<Array<HTMLElement | null>>([]);
  const descRefs = useRef<Array<HTMLElement | null>>([]);
  const stepRef = useRef(-1);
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

    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const coarseQuery = window.matchMedia("(pointer: coarse)");
    const stopPin = () => {
      if (usesPinnedStory()) return;
      cancelled = true;
      pinRef.current = null;
      revert?.();
      revert = undefined;
    };
    desktopQuery.addEventListener("change", stopPin);
    coarseQuery.addEventListener("change", stopPin);

    if (!usesPinnedStory()) {
      return () => {
        cancelled = true;
        cancelAnimationFrame(frame);
        desktopQuery.removeEventListener("change", stopPin);
        coarseQuery.removeEventListener("change", stopPin);
        window.removeEventListener("reflow:jump", onJump);
      };
    }

    const paint = (p: number) => {
      const heroIn = 1 - ramp(p, 0.1, 0.16);
      const chapterIn = ramp(p, 0.1, 0.16);
      const diagramIn = 1 - ramp(p, 0.36, 0.46);
      const moveIn = ramp(p, 0.38, 0.48) * (1 - ramp(p, 0.52, 0.62));
      const rescueIn = ramp(p, 0.54, 0.64) * (1 - ramp(p, 0.68, 0.78));
      const proveIn = ramp(p, 0.7, 0.82);
      const handoff = easeOut(chapterIn);
      place(heroRef.current, heroIn, (1 - heroIn) * -16);
      place(chapterRef.current, chapterIn, (1 - handoff) * 16);
      place(pillsRef.current, diagramIn, 0, 0.96 + diagramIn * 0.04);
      place(moveRef.current, moveIn, (1 - Math.min(1, moveIn)) * 16);
      place(rescueRef.current, rescueIn, (1 - Math.min(1, rescueIn)) * 16);
      place(proveRef.current, proveIn, (1 - Math.min(1, proveIn)) * 16);
      place(statsRef.current, heroIn, 0);
      place(lineRef.current, chapterIn, 0);
      if (shellRef.current) shellRef.current.style.transform = `translateY(${-ramp(p, 0.9, 1) * 32}px)`;
      if (captionRef.current) captionRef.current.style.opacity = String(heroIn);
      if (sampleRef.current) {
        const on = chapterIn > 0.45;
        sampleRef.current.style.opacity = on ? "1" : "0";
        sampleRef.current.style.pointerEvents = on ? "auto" : "none";
      }
      const next = p < 0.42 ? 0 : p < 0.56 ? 1 : p < 0.72 ? 2 : 3;
      const showStep = p > 0.12;
      railRefs.current.forEach((el, index) => {
        if (!el) return;
        const active = showStep && index === next;
        el.classList.toggle("text-reflow-teal", active);
        el.classList.toggle("text-muted", !active);
      });
      if (next === stepRef.current) return;
      stepRef.current = next;
      if (lineRef.current) lineRef.current.textContent = STEPS[next].line;
      nameRefs.current.forEach((el, index) => {
        if (!el) return;
        const active = index === next;
        el.classList.toggle("text-reflow-teal", active);
        el.classList.toggle("text-muted", !active);
      });
      descRefs.current.forEach((el, index) => {
        if (el) el.hidden = index !== next;
      });
    };

    (async () => {
      const gsapMod = await import("gsap");
      const st = await import("gsap/ScrollTrigger");
      if (cancelled || !usesPinnedStory() || !rootRef.current) return;
      const gsap = gsapMod.default;
      gsap.registerPlugin(st.ScrollTrigger);
      st.ScrollTrigger.config({ ignoreMobileResize: true });
      const ctx = gsap.context(() => {
        const trigger = st.ScrollTrigger.create({
          trigger: rootRef.current,
          start: "top top",
          end: "+=300%",
          pin: true,
          scrub: true,
          anticipatePin: 1,
          onUpdate: (self) => paint(self.progress),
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
      desktopQuery.removeEventListener("change", stopPin);
      coarseQuery.removeEventListener("change", stopPin);
      window.removeEventListener("reflow:jump", onJump);
    };
  }, []);

  return (
    <div className={reduced ? "story-reduced" : undefined}>
      <section
        ref={rootRef}
        id="how"
        data-screen="hero"
        className="story-hero relative bg-canvas"
      >
        <div ref={shellRef} className="flex flex-col px-4 pb-2 pt-20 sm:px-6 lg:h-full lg:min-h-0 lg:pb-3 lg:pt-16">
          <div className="mx-auto grid w-full max-w-[1120px] items-center gap-5 lg:flex-1 lg:content-center lg:grid-cols-2 lg:gap-16">
            <div className="relative min-h-[148px]">
              <div ref={heroRef}>
                <h1 className="max-w-[14ch] text-[32px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink min-[735px]:text-[40px] min-[1069px]:text-[56px]">
                  Move patients. Rescue the medicine.
                </h1>
                <p className="mt-4 max-w-md text-base text-muted lg:mt-6">
                  An overloaded hospital sends waiting patients to a sister site with empty beds, and
                  brings back medicine before it expires.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-4 lg:mt-8 lg:gap-6">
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

              <div ref={chapterRef} aria-hidden className="pointer-events-none absolute inset-0 opacity-0 max-lg:hidden">
                <p className="text-xs text-muted">How it works</p>
                <ol className="mt-6 flex gap-4 overflow-x-auto lg:flex-col lg:gap-2">
                  {STEPS.map((item, index) => (
                    <li key={item.id}>
                      <p
                        ref={(node) => {
                          nameRefs.current[index] = node;
                        }}
                        className="text-xl font-semibold tracking-[-0.01em] text-muted"
                      >
                        {item.name}
                      </p>
                      <p
                        ref={(node) => {
                          descRefs.current[index] = node;
                        }}
                        hidden
                        className="mt-2 max-w-xs text-sm text-muted"
                      >
                        {item.line}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="relative mx-auto w-[250px] sm:w-[320px] lg:h-[360px] lg:w-full lg:max-w-[480px]">
              <div ref={pillsRef} className="relative lg:absolute lg:inset-0">
                <HeroPills />
              </div>
              <Scene layerRef={moveRef}>
                <Stage index={1} />
              </Scene>
              <Scene layerRef={rescueRef}>
                <Stage index={2} />
              </Scene>
              <Scene layerRef={proveRef}>
                <Stage index={3} compact />
              </Scene>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[1120px] shrink-0 pb-3 pt-2 sm:pb-6 sm:pt-4">
            <div>
              <div className="relative h-16">
                <div ref={statsRef} className="absolute inset-0 grid grid-cols-3 gap-4">
                  <Stat value={String(counts.beds)} label="beds freed" layer="L1" />
                  <Stat value={String(counts.kits)} label="kits rescued" layer="L1" />
                  <Stat value={`${counts.co2.toFixed(1)} t`} label="CO₂ saved" layer="L2" />
                </div>
                <p ref={lineRef} className="absolute inset-0 hidden items-center text-sm text-muted opacity-0 lg:flex">
                  {STEPS[0].line}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-hairline pt-4">
                <ol className="hidden gap-4 lg:flex">
                  {STEPS.map((item, index) => (
                    <li
                      key={item.id}
                      ref={(node) => {
                        railRefs.current[index] = node;
                      }}
                      className="text-xs font-semibold text-muted"
                    >
                      {item.name}
                    </li>
                  ))}
                </ol>
                <p ref={captionRef} className="text-xs text-muted">
                  L1/L2 illustration, not a bill · 10Alytics Global Hackathon 2026 · UN SDG 12
                </p>
                <a
                  ref={sampleRef}
                  href="/app/moves"
                  className="pointer-events-none text-sm font-semibold text-action opacity-0 max-lg:hidden sm:ml-auto"
                >
                  Open a sample decision
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
      <div id="chapters" className="story-chapters bg-canvas">
        <ChapterList />
      </div>
    </div>
  );
}

function place(node: HTMLElement | null, opacity: number, y: number, scale = 1) {
  if (!node) return;
  node.style.opacity = String(opacity);
  node.style.transform = scale === 1 ? `translate3d(0, ${y}px, 0)` : `translate3d(0, ${y}px, 0) scale(${scale})`;
  if (opacity < 0.4) node.style.pointerEvents = "none";
  else node.style.pointerEvents = "";
}

function Scene({
  layerRef,
  children,
}: {
  layerRef: RefObject<HTMLDivElement | null>;
  children: React.ReactNode;
}) {
  return (
    <div ref={layerRef} className="pointer-events-none absolute inset-0 overflow-hidden opacity-0 max-lg:hidden">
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
    <div className="relative mx-auto h-[200px] w-[250px] sm:h-[248px] sm:w-[320px] lg:h-full lg:w-full">
      <div
        aria-hidden
        className="pointer-events-none absolute right-8 top-4 h-10 w-5 -rotate-45 rounded-full bg-teal-wash sm:right-10 sm:h-14 sm:w-7 lg:right-6 lg:top-3 lg:h-24 lg:w-12"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-4 left-8 h-10 w-5 -rotate-45 rounded-full border border-hairline sm:bottom-6 sm:left-10 sm:h-14 sm:w-7 lg:bottom-4 lg:left-8 lg:h-24 lg:w-12"
      />
      <div className="absolute left-14 top-2 h-[120px] w-[72px] -rotate-45 overflow-hidden rounded-full ring-4 ring-paper sm:left-16 sm:top-3 sm:h-[150px] sm:w-[90px] lg:left-8 lg:top-1 lg:h-[240px] lg:w-[148px]">
        <Image
          src="/wf2/photos/hero-ward.jpg"
          alt="Clinicians at an acute hospital ward station"
          fill
          priority
          sizes="(max-width: 640px) 160px, 240px"
          className="rotate-45 scale-[1.45] object-cover object-top"
        />
      </div>
      <div className="absolute bottom-2 right-12 h-[104px] w-[64px] -rotate-45 overflow-hidden rounded-full ring-4 ring-paper sm:bottom-3 sm:right-14 sm:h-[132px] sm:w-[80px] lg:bottom-1 lg:right-6 lg:h-[208px] lg:w-[132px]">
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
