"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Reveal from "./Reveal";
import { XRAY_URL } from "@/lib/links";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// What the free X-ray scan looks at (agent-xray/README.md, the free scan).
const CHECKS = [
  "Which AI bots your robots.txt lets in",
  "What ChatGPT, Claude and Perplexity get, next to what a browser gets",
  "Whether you offer llms.txt, Markdown and a sitemap",
  "A readiness score and the three findings that matter most",
];

// Bars of a drawn page: width in %, and whether the drawing's agent gets that part.
const BARS = [
  [62, true],
  [90, true],
  [78, false],
  [100, false],
  [45, true],
  [84, false],
] as const;

export default function XrayBand() {
  const stage = useRef<HTMLDivElement>(null);

  // A scan line passes over the two drawings as they scroll by, and the parts the agent misses fade away.
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: stage.current, start: "top 85%", end: "center 45%", scrub: true },
        });
        tl.fromTo(".xray-line", { top: "0%" }, { top: "100%", ease: "none", duration: 1 }, 0);
        tl.fromTo(".xray-missed", { opacity: 1 }, { opacity: 0.14, stagger: 0.2, duration: 0.3 }, 0.3);
      });
    },
    { scope: stage },
  );

  return (
    <section id="xray" className="relative scroll-mt-24 border-t border-line px-6 py-28 sm:py-32">
      <div className="mx-auto grid max-w-[1200px] items-center gap-14 lg:grid-cols-2">
        <Reveal>
          <p className="mono text-[11px] uppercase tracking-[0.22em] text-brand-soft">ELAH X-ray</p>
          <h2 className="mt-4 max-w-xl text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-6xl">
            See your page the way an AI agent does.
          </h2>
          <ul className="mt-8 space-y-4">
            {CHECKS.map((c) => (
              <li key={c} className="flex gap-3 text-[16px] leading-snug text-muted">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-button" />
                {c}
              </li>
            ))}
          </ul>
          <a
            href={XRAY_URL}
            className="mt-9 inline-flex items-center rounded-full bg-button px-7 py-3.5 text-[15px] font-semibold text-white shadow-button transition hover:-translate-y-0.5 hover:bg-brand-hover"
          >
            Scan your page
          </a>
          <p className="mt-3 text-[13px] text-dim">Free. No signup.</p>
        </Reveal>

        <div
          ref={stage}
          role="img"
          aria-label="Illustration: a page as a browser shows it, next to the same page with parts missing for an AI agent."
          className="relative grid grid-cols-2 gap-4"
        >
          {["A browser", "An AI agent"].map((who, col) => (
            <div key={who} className="glass rounded-3xl p-4 sm:p-5">
              <p className="mono text-[11px] text-dim">{who}</p>
              <div className="mt-4 space-y-3">
                {BARS.map(([width, seen], i) => (
                  <div
                    key={i}
                    className={`h-7 rounded-lg ${i === 0 ? "bg-brand/40" : "bg-ov/10"} ${col === 1 && !seen ? "xray-missed opacity-[0.14]" : ""}`}
                    style={{ width: `${width}%` }}
                  />
                ))}
              </div>
            </div>
          ))}
          <div className="xray-line pointer-events-none absolute -inset-x-2 top-1/2 h-px bg-button shadow-[0_0_24px_4px_rgb(16_134_252_/_0.55)]" />
        </div>
      </div>
    </section>
  );
}
