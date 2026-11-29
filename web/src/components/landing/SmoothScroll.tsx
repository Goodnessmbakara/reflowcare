"use client";

import { useEffect } from "react";
import { registerLenis } from "@/lib/scroll";
import { prefersReducedMotion, usesPinnedStory } from "@/lib/utils";

export function SmoothScroll() {
  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const coarseQuery = window.matchMedia("(pointer: coarse)");
    let destroy: (() => void) | undefined;
    let cancelled = false;
    const stop = () => {
      if (usesPinnedStory()) return;
      cancelled = true;
      destroy?.();
      destroy = undefined;
    };
    desktopQuery.addEventListener("change", stop);
    coarseQuery.addEventListener("change", stop);
    if (prefersReducedMotion() || !usesPinnedStory()) {
      return () => {
        desktopQuery.removeEventListener("change", stop);
        coarseQuery.removeEventListener("change", stop);
      };
    }

    (async () => {
      const [{ default: Lenis }, gsapMod, st] = await Promise.all([
        import("lenis"),
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled || !usesPinnedStory()) return;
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
      desktopQuery.removeEventListener("change", stop);
      coarseQuery.removeEventListener("change", stop);
    };
  }, []);

  return null;
}
