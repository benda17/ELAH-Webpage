"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { scrollToTarget, setLenis } from "@/lib/smooth-scroll";

gsap.registerPlugin(ScrollTrigger);

// Lenis smooth scrolling on GSAP's clock, and the reading-progress line at the top of the window.
// Visitors who asked for less motion keep the browser's own scrolling.
export default function SmoothScroll() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({ anchors: true });
      setLenis(lenis);
      lenis.on("scroll", ScrollTrigger.update);
      const raf = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);

      return () => {
        gsap.ticker.remove(raf);
        gsap.ticker.lagSmoothing(500, 33);
        lenis.destroy();
        setLenis(null);
      };
    });

    const progress = gsap.fromTo(
      bar.current,
      { scaleX: 0 },
      { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: true } },
    );

    // Fonts and the live demos change the page's height after the triggers were measured. The demos are hidden
    // until asked for, so watch the body rather than any one section.
    let timer = 0;
    const resized = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    });
    resized.observe(document.body);

    // A link from another page (/#apact, /#faq): the browser jumps before the triggers exist, and measuring them
    // moves the page. Jump again once the fonts are in, unless the visitor has already started scrolling.
    // (#live is ShowOnLiveLink's, which has to open the section first.)
    let moved = false;
    let mounted = true;
    const took = () => {
      moved = true;
    };
    const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    inputs.forEach((type) => window.addEventListener(type, took, { passive: true }));
    const id = window.location.hash.slice(1);
    let settle = 0;
    if (id && id !== "live") {
      document.fonts.ready.then(() => {
        if (!mounted) return;
        settle = window.setTimeout(() => {
          const target = document.getElementById(id);
          if (!target || moved) return;
          ScrollTrigger.refresh();
          scrollToTarget(target, { immediate: true });
        }, 300);
      });
    }

    return () => {
      mounted = false;
      window.clearTimeout(settle);
      inputs.forEach((type) => window.removeEventListener(type, took));
      window.clearTimeout(timer);
      resized.disconnect();
      progress.scrollTrigger?.kill();
      progress.kill();
      media.revert();
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]">
      <div ref={bar} className="h-full origin-left scale-x-0 bg-button" />
    </div>
  );
}
