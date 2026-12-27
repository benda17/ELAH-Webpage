"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Reveal from "./Reveal";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const ROWS = [
  {
    old: "Is this a human?",
    next: "What was this agent asked to do, and is it still doing that?",
  },
  {
    old: "Keep bots out",
    next: "Let loyal agents through. Hold the ones that break their task",
  },
  {
    old: "Puzzles for everyone",
    next: "No puzzles for most people, no questions for agents",
  },
] as const;

export default function Shift() {
  const rows = useRef<HTMLDivElement>(null);

  // Scrolling strikes out one old question at a time and brings in its replacement. The markup is the finished
  // state, which is also what visitors who asked for less motion see.
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const olds = gsap.utils.toArray<HTMLElement>(".shift-old");
        const news = gsap.utils.toArray<HTMLElement>(".shift-new");
        const tl = gsap.timeline({
          scrollTrigger: { trigger: rows.current, start: "top 90%", end: "bottom 85%", scrub: 0.4 },
        });
        olds.forEach((old, i) => {
          tl.fromTo(old, { backgroundSize: "0% 2px" }, { backgroundSize: "100% 2px", ease: "none" });
          tl.fromTo(news[i], { opacity: 0.12, x: 32 }, { opacity: 1, x: 0 }, "<0.25");
        });
      });
    },
    { scope: rows },
  );

  return (
    <section id="apact" className="relative scroll-mt-24 border-t border-line px-6 py-28 sm:py-32">
      <div className="mx-auto max-w-[1200px]">
        <Reveal>
          <p className="mono text-[11px] uppercase tracking-[0.22em] text-brand-soft">APACT · The shift</p>
          <h2 className="mt-4 max-w-3xl text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-6xl">
            The web needs an answer beyond “Are you human?”
          </h2>
        </Reveal>

        <div ref={rows} className="mt-14 grid gap-5 md:grid-cols-[minmax(0,0.8fr)_auto_minmax(0,1.2fr)] md:items-stretch">
          <Reveal className="rounded-3xl border border-line bg-ov/[0.015] p-7">
            <p className="mono text-[10px] uppercase tracking-[0.2em] text-dim">Old web</p>
            <ul className="mt-6 space-y-6">
              {ROWS.map((r) => (
                <li key={r.old} className="text-lg text-dim">
                  <s className="shift-old struck">{r.old}</s>
                </li>
              ))}
            </ul>
          </Reveal>
          <div aria-hidden className="hidden items-center md:flex">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-brand/40 bg-brand/10 text-xl text-brand-soft">
              →
            </span>
          </div>
          <Reveal delay={120} className="glass glow-blue rounded-3xl p-7">
            <p className="mono text-[10px] uppercase tracking-[0.2em] text-brand-soft">Agentic web</p>
            <ul className="mt-6 space-y-6">
              {ROWS.map((r) => (
                <li key={r.next} className="shift-new flex gap-3 text-lg font-medium leading-snug text-ink">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-button shadow-[0_0_12px_rgb(16_134_252_/_0.8)]" />
                  {r.next}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
