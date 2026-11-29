"use client";

import { useEffect } from "react";
import { prefersReducedMotion } from "@/lib/utils";

export function SmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let destroy: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      const [{ default: Lenis }, gsapMod, st] = await Promise.all([
        import("lenis"),
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      const gsap = gsapMod.default;
      gsap.registerPlugin(st.ScrollTrigger);
      const lenis = new Lenis({ duration: 1.05, smoothWheel: true, anchors: true });
      lenis.on("scroll", st.ScrollTrigger.update);
      if (window.location.hash) {
        lenis.scrollTo(window.location.hash, { immediate: true });
      }
      const tick = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      destroy = () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    })();

    return () => {
      cancelled = true;
      destroy?.();
    };
  }, []);

  return null;
}
