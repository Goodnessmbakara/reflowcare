type LenisLike = {
  scrollTo: (
    target: number | string | HTMLElement,
    opts?: { duration?: number; immediate?: boolean },
  ) => void;
};

let lenis: LenisLike | null = null;

export function registerLenis(next: LenisLike | null) {
  lenis = next;
}

/** Ease-out scroll. 400ms matches the motion rule for UI moves. */
export function scrollToY(target: number | string | HTMLElement, immediate = false) {
  if (typeof window === "undefined") return;
  if (lenis) {
    lenis.scrollTo(target, { duration: immediate ? 0 : 0.4, immediate });
    return;
  }
  if (typeof target === "number") {
    window.scrollTo({ top: target, behavior: immediate ? "auto" : "smooth" });
    return;
  }
  const node = typeof target === "string" ? document.querySelector(target) : target;
  node?.scrollIntoView({ behavior: immediate ? "auto" : "smooth", block: "start" });
}
