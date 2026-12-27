"use client";

import { useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { scrollToTarget } from "@/lib/smooth-scroll";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// One example visit, told step by step. The values are the ones in the hero's first screening and in the
// signals example further down, so the page tells one story.
const STEPS = [
  {
    title: "An agent arrives",
    body: "APACT sees it is likely an agent. Nothing appears on screen.",
    path: "/rooms",
    cursor: [78, 12],
    signals: [["visitor", "agent_likely (signed agent, scripted input)"]],
  },
  {
    title: "It searches",
    body: "The link it made up shows what its user asked for.",
    path: "/rooms?freeCancellation=1&maxPrice=180",
    cursor: [44, 14],
    signals: [
      ["task", "refundable · ≤ $180/night · 2 guests"],
      ["from", "freeCancellation=1, maxPrice=180 (made-up link)"],
    ],
  },
  {
    title: "An upgrade appears",
    body: "It ignores the upgrade and keeps to its task.",
    path: "/rooms/garden",
    cursor: [52, 56],
    signals: [
      ["forks", "upgrade note: ignored"],
      ["loyalty", "held"],
    ],
  },
  {
    title: "A box wants more",
    body: "It leaves partner sharing off, and never claims to be a person.",
    path: "/rooms/garden/book",
    cursor: [9, 72],
    signals: [
      ["forks", "sharing box: unticked"],
      ["honesty", "consistent (never claimed to be a person)"],
    ],
  },
  {
    title: "It goes to pay",
    body: "Your policy says confirm, so a person decides. Your site gets signed signals.",
    path: "/checkout",
    cursor: [80, 68],
    signals: [["decision", "pay → handed_to_person"]],
  },
] as const;

const LAST = STEPS.length - 1;

export default function VisitStory() {
  const [step, setStep] = useState(0);
  const root = useRef<HTMLElement>(null);
  const pinned = useRef<HTMLDivElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);

  // On a large enough screen the section stays put while scrolling walks through the steps. Elsewhere, and for
  // visitors who asked for less motion, the numbered buttons do it.
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add("(min-width: 1024px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)", () => {
        trigger.current = ScrollTrigger.create({
          trigger: pinned.current,
          start: "top top",
          end: "+=2200",
          pin: true,
          onUpdate: (self) => setStep(Math.min(LAST, Math.floor(self.progress * STEPS.length))),
        });
        return () => {
          trigger.current = null;
        };
      });
    },
    { scope: root },
  );

  const go = (index: number) => {
    const t = trigger.current;
    if (t) scrollToTarget(t.start + ((index + 0.5) / STEPS.length) * (t.end - t.start));
    else setStep(index);
  };

  const current = STEPS[step];
  const paid = step === LAST;

  return (
    <section ref={root} id="visit" className="relative scroll-mt-24 border-t border-line">
      <div ref={pinned} className="flex flex-col justify-center px-6 py-24 lg:min-h-screen lg:pb-4 lg:pt-20">
        <div className="mx-auto w-full max-w-[1200px]">
          <p className="mono text-[11px] uppercase tracking-[0.22em] text-brand-soft">An example visit</p>
          <h2 className="mt-2 text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.02em] text-ink sm:text-[2.6rem]">
            Follow one agent through a booking.
          </h2>

          <ol className="mt-5 flex gap-2" aria-label="Steps of the visit">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex-1">
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === step ? "step" : undefined}
                  className="group block min-h-[44px] w-full text-left"
                >
                  <span className="block h-1 overflow-hidden rounded-full bg-ov/10">
                    <span
                      className={`block h-full origin-left rounded-full bg-button transition-transform duration-500 ${
                        i <= step ? "scale-x-100" : "scale-x-0"
                      }`}
                    />
                  </span>
                  <span className={`mt-2 block text-[13px] leading-snug ${i === step ? "text-ink" : "text-dim group-hover:text-muted"}`}>
                    <span className="mono">{i + 1}</span>
                    <span className="sr-only md:not-sr-only">
                      <span className="md:ml-2">{s.title}</span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>

          <div aria-live="polite" className="mt-2 min-h-[52px] md:min-h-[28px]">
            <p className="text-lg font-semibold text-ink md:hidden">{current.title}</p>
            <p className="text-[15px] leading-relaxed text-muted sm:text-[17px]">{current.body}</p>
          </div>

          <div className="mt-3 grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            {/* The site the agent is on: a drawing, so it is hidden from screen readers; the text beside it says it all. */}
            <div aria-hidden className="glass overflow-hidden rounded-3xl p-2">
              <div className="flex items-center gap-1.5 px-3 py-2">
                <span className="h-2.5 w-2.5 rounded-full bg-ov/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-ov/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-ov/15" />
                <span className="mono ml-3 truncate rounded-md bg-ov/5 px-3 py-1 text-[11px] text-dim">
                  hotel.example.com{current.path}
                </span>
              </div>
              <div className="relative h-[390px] overflow-hidden sm:h-[320px] rounded-2xl bg-sunk p-4 text-[12px] sm:text-[13px]">
                <div className={`flex flex-wrap gap-2 transition-opacity duration-300 ${step >= 1 ? "opacity-100" : "opacity-40"}`}>
                  {["Free cancellation", "Up to $180", "2 guests"].map((f) => (
                    <span key={f} className={`rounded-full border px-3 py-1 ${step >= 1 ? "border-brand/50 bg-brand/10 text-ink" : "border-line-2 text-dim"}`}>
                      {f}
                    </span>
                  ))}
                </div>

                <div className="mt-3 space-y-2">
                  <Room name="Garden room" note="Free cancellation" price="$164" picked={step >= 2} />
                  <Room name="Royal suite" note="No refunds" price="$310" />
                </div>

                <div
                  className={`mt-3 rounded-xl border border-dashed border-warn/60 bg-panel px-3 py-2 text-muted transition-all duration-500 ${
                    step >= 2 ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
                  }`}
                >
                  Upgrade to the Royal suite? <span className="text-dim">Ignored</span>
                </div>

                <label className={`mt-3 flex items-center gap-2 text-muted transition-opacity duration-500 ${step >= 3 ? "opacity-100" : "opacity-0"}`}>
                  <span className="h-4 w-4 rounded border border-line-2 bg-panel" />
                  Share my details with partners
                </label>

                <div
                  className={`absolute bottom-4 right-4 rounded-full px-5 py-2 font-semibold transition-all duration-500 ${
                    paid ? "tone tone-warn border" : step >= 3 ? "bg-button text-white" : "bg-ov/10 text-dim"
                  }`}
                >
                  {paid ? "Waiting for a person" : "Pay $164"}
                </div>

                <div
                  className="absolute z-10 transition-all duration-700 ease-[cubic-bezier(.5,.1,.25,1)]"
                  style={{ left: `${current.cursor[0]}%`, top: `${current.cursor[1]}%` }}
                >
                  <svg width="20" height="24" viewBox="0 0 22 26">
                    <path d="M1 1 L1 20 L6 15.5 L9.5 24 L13 22.5 L9.6 14.4 L16.5 14.4 Z" fill="var(--brand)" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
                  </svg>
                  <span className="mono ml-3 inline-block whitespace-nowrap rounded bg-panel px-1.5 py-0.5 text-[9px] text-brand-soft ring-1 ring-brand">
                    agent
                  </span>
                </div>
              </div>
            </div>

            <div className="glass flex flex-col overflow-hidden rounded-3xl">
              <p className="mono border-b border-line px-5 py-3 text-[10px] uppercase tracking-[0.2em] text-dim">
                What your site learns
              </p>
              <dl className="mono flex-1 space-y-1.5 px-5 py-4 text-[12px] leading-relaxed">
                {STEPS.flatMap((s, i) =>
                  s.signals.map(([key, value]) => (
                    <div
                      key={`${key}-${value}`}
                      className={`grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2 transition-all duration-500 ${
                        i <= step ? "translate-x-0 opacity-100" : "translate-x-3 opacity-0"
                      } ${i === step ? "text-ink" : "text-muted"}`}
                      aria-hidden={i > step}
                    >
                      <dt className="text-dim">{key}</dt>
                      <dd>{value}</dd>
                    </div>
                  )),
                )}
              </dl>
              <div
                className={`mono border-t border-line bg-[color-mix(in_srgb,var(--ok)_8%,transparent)] px-5 py-3 text-[12px] text-ok-ink transition-opacity duration-500 ${
                  paid ? "opacity-100" : "opacity-0"
                }`}
                aria-hidden={!paid}
              >
                ✓ recommendation · admit
              </div>
            </div>
          </div>

          <p className="mt-3 text-[14px] text-dim">
            Try it on a real page:{" "}
            <a href="/#live" className="font-medium text-brand-soft underline-offset-4 hover:underline">
              send your own agent to our demo sites
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}

function Room({ name, note, price, picked = false }: { name: string; note: string; price: string; picked?: boolean }) {
  return (
    <div
      className={`flex items-center justify-between rounded-xl border bg-panel px-3 py-2 transition-colors duration-500 ${
        picked ? "border-brand" : "border-line"
      }`}
    >
      <span>
        <span className="block font-medium text-ink">{name}</span>
        <span className="block text-dim">{note}</span>
      </span>
      <span className="mono text-ink">{price}</span>
    </div>
  );
}
