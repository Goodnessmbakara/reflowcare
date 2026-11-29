import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Wide screens with a mouse. Phones keep native scrolling even if the first layout pass is wide. */
export function usesPinnedStory() {
  if (typeof window === "undefined") return false;
  const wide =
    window.innerWidth >= 1024 && window.matchMedia("(min-width: 1024px)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  return wide && !coarse && !prefersReducedMotion();
}
