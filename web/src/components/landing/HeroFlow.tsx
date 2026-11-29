"use client";

import { BedDouble, Package, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { prefersReducedMotion } from "@/lib/utils";

const PATIENTS = [0, 1, 2, 3, 4];
const KITS = [0, 1, 2];

function ease(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - x, 3);
}

export function HeroFlow() {
  const pinRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let ctx: { revert: () => void } | undefined;
    let frame = 0;
    let cancelled = false;

    if (prefersReducedMotion()) {
      setProgress(1);
      return;
    }

    const narrow = window.matchMedia("(max-width: 767px)").matches;
    if (narrow) {
      const start = performance.now();
      const run = (now: number) => {
        const t = Math.min(1, (now - start) / 2400);
        setProgress(ease(t));
        if (t < 1) frame = requestAnimationFrame(run);
      };
      frame = requestAnimationFrame(run);
      return () => cancelAnimationFrame(frame);
    }

    (async () => {
      const gsapMod = await import("gsap");
      const st = await import("gsap/ScrollTrigger");
      if (cancelled || !pinRef.current) return;
      const gsap = gsapMod.default;
      gsap.registerPlugin(st.ScrollTrigger);
      ctx = gsap.context(() => {
        st.ScrollTrigger.create({
          trigger: pinRef.current,
          start: "top 64px",
          end: "+=120%",
          pin: true,
          scrub: 0.4,
          onUpdate: (self) => setProgress(self.progress),
        });
      }, pinRef);
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      ctx?.revert();
    };
  }, []);

  const calm = progress > 0.82;

  return (
    <section ref={pinRef} id="top" data-screen="hero" className="bg-canvas">
      <div className="mx-auto grid max-w-[1120px] items-center gap-16 px-6 py-16 lg:grid-cols-2 lg:py-[120px]">
        <div>
          <h1 className="max-w-[14ch] text-[32px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink min-[735px]:text-[40px] min-[1069px]:text-[56px]">
            Move patients. Rescue the medicine.
          </h1>
          <p className="mt-6 max-w-md text-base text-muted">
            An overloaded hospital sends waiting patients to a sister site with empty beds, and
            brings back medicine before it expires.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <Button asChild size="landing">
              <a href="#simulator">See what your country could save</a>
            </Button>
            <a href="#how" className="text-sm font-semibold text-action">
              How it works
            </a>
          </div>
        </div>

        <div>
          <div className="rounded-2xl border border-hairline bg-paper p-4 sm:p-6">
            <div className="grid grid-cols-2 gap-4">
              <Node
                wash={calm ? "bg-teal-wash" : "bg-amber-wash"}
                kicker="Overloaded"
                kickerClass={calm ? "text-reflow-teal" : "text-watch"}
                name="City General"
                caption={calm ? "Queue cleared" : "Wait cliff · 19 weeks"}
              />
              <Node
                wash={calm ? "bg-teal-wash" : "bg-green-wash"}
                kicker="Spare capacity"
                kickerClass={calm ? "text-reflow-teal" : "text-clear"}
                name="St. Mary's"
                caption={calm ? "Patients settled" : "18 open beds · kits expire in 18 days"}
              >
                <div className="mt-4 grid grid-cols-4 gap-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <span
                      key={i}
                      className="flex h-8 items-center justify-center rounded-lg border border-hairline bg-paper text-muted"
                    >
                      <BedDouble size={16} strokeWidth={1.75} aria-hidden />
                    </span>
                  ))}
                </div>
              </Node>
            </div>
            <div className="relative mt-4 h-16">
              {PATIENTS.map((i) => {
                const t = ease((progress - i * 0.05) / 0.6);
                const left = 4 + i * 8 + t * 48;
                return (
                  <span
                    key={`p-${i}`}
                    className="absolute top-4 flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-paper text-ink"
                    style={{ left: `${left}%` }}
                    title="Patient"
                  >
                    <User size={16} strokeWidth={1.75} aria-hidden />
                  </span>
                );
              })}
              {KITS.map((i) => {
                const t = ease((progress - 0.08 - i * 0.06) / 0.6);
                const left = 70 + i * 8 - t * 58;
                return (
                  <span
                    key={`k-${i}`}
                    className="absolute top-4 flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-paper text-ink"
                    style={{ left: `${left}%` }}
                    title="Kit"
                  >
                    <Package size={16} strokeWidth={1.75} aria-hidden />
                  </span>
                );
              })}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted">
            <span className="inline-flex items-center gap-2">
              <User size={16} strokeWidth={1.75} aria-hidden /> Patient
            </span>
            <span className="inline-flex items-center gap-2">
              <Package size={16} strokeWidth={1.75} aria-hidden /> Kit
            </span>
          </div>
          <p
            className="num mt-4 text-sm text-saved transition-opacity"
            style={{ opacity: progress > 0.72 ? 1 : 0 }}
          >
            Saved £2,235,938 · 68,680 kWh · 686,800 L · 98.1 t CO₂
          </p>
          <p className="mt-2 text-xs text-muted">
            Illustration of a UK sister-site move. L1 synthetic waits. L2 unit costs. Not a bill.
          </p>
        </div>
      </div>
    </section>
  );
}

function Node({
  wash,
  kicker,
  kickerClass,
  name,
  caption,
  children,
}: {
  wash: string;
  kicker: string;
  kickerClass: string;
  name: string;
  caption: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`rounded-2xl p-4 ${wash}`}>
      <p className={`text-xs font-semibold ${kickerClass}`}>{kicker}</p>
      <p className="mt-2 text-sm font-semibold text-ink">{name}</p>
      <p className="mt-2 text-xs text-muted">{caption}</p>
      {children}
    </div>
  );
}
