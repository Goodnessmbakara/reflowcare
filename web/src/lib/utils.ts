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

/** Wide screens with a mouse or no touch pointer. Phones and tablets keep native scrolling. */
export function usesPinnedStory() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(min-width: 1024px)").matches &&
    !window.matchMedia("(pointer: coarse)").matches &&
    !prefersReducedMotion()
  );
}
