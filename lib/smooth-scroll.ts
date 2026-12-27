import type Lenis from "lenis";

// The landing page's Lenis instance, for code that scrolls by itself (ShowOnLiveLink, the visit steps).
// Null on other pages and for visitors who asked for less motion.
let lenis: Lenis | null = null;

export const setLenis = (instance: Lenis | null) => {
  lenis = instance;
};

/** Scroll to an element or a position, smoothly where Lenis runs. */
export function scrollToTarget(target: HTMLElement | number, { immediate = false } = {}) {
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(target, { immediate, force: true });
    return;
  }
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior = immediate ? "instant" : reduced ? "auto" : "smooth";
  if (typeof target === "number") window.scrollTo({ top: target, behavior });
  else target.scrollIntoView({ behavior });
}
