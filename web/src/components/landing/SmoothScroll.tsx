"use client";

import { useEffect } from "react";
import { registerLenis } from "@/lib/scroll";
import { prefersReducedMotion, usesPinnedStory } from "@/lib/utils";

export function SmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion() || !usesPinnedStory()) return;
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
      st.ScrollTrigger.config({ ignoreMobileResize: true });
      const lenis = new Lenis({
        duration: 0.4,
        easing: (t: number) => 1 - Math.pow(1 - t, 3),
        smoothWheel: true,
        syncTouch: false,
        anchors: true,
      });
      registerLenis(lenis);
      lenis.on("scroll", () => {
        st.ScrollTrigger.update();
      });
      if (window.location.hash && window.location.hash !== "#how") {
        lenis.scrollTo(window.location.hash, { immediate: true });
      }
      const tick = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      st.ScrollTrigger.refresh();
      destroy = () => {
        gsap.ticker.remove(tick);
        registerLenis(null);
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
