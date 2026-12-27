import type { ReactNode } from "react";
import Reveal from "./Reveal";

// Every answer restates the terms or the privacy notice. Change those first, then this.
const QUESTIONS: { q: string; a: ReactNode }[] = [
  {
    q: "Will my visitors see anything?",
    a: "Most people see nothing, and there are no puzzles or questions. On sites that add the screening step, a person may be asked to press and hold a button.",
  },
  {
    q: "Does APACT block agents?",
    a: "It reports what it observed and recommends a response. Whether to let a visitor in, hold them or ask a person to confirm is your decision.",
  },
  {
    q: "What does it cost?",
    a: "APACT is free during the beta. We will tell account holders by email before we end it or start charging.",
  },
  {
    q: "Does it read what people type?",
    a: "No. We never receive what a visitor types into a field. We receive page, link and field names, and counts and timings of clicks, key presses and pointer movement, among the technical details listed in the privacy notice.",
  },
  {
    q: "Where is visit data kept, and for how long?",
    a: "APACT runs in Frankfurt and stores data in Ireland. Visit data from your website is deleted 90 days after the visit. Totals that don’t describe individual visits may be kept for about 13 months.",
  },
  {
    q: "Do I need to tell my visitors?",
    a: "Yes. You are responsible for telling them in your own privacy notice and for having a lawful basis to use APACT.",
  },
];

export default function Faq() {
  return (
    <section id="faq" className="relative scroll-mt-24 border-t border-line px-6 py-28 sm:py-32">
      <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)]">
        <Reveal>
          <p className="mono text-[11px] uppercase tracking-[0.22em] text-brand-soft">Questions</p>
          <h2 className="mt-4 text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-6xl">
            Questions site owners ask.
          </h2>
          <p className="mt-5 text-[15px] leading-relaxed text-muted">
            The full detail is in the <a href="/terms" className="text-brand-soft underline underline-offset-4">beta terms</a>{" "}
            and the <a href="/privacy" className="text-brand-soft underline underline-offset-4">privacy notice</a>.
          </p>
        </Reveal>
        <div className="space-y-3">
          {QUESTIONS.map((item) => (
            <details key={item.q} name="faq" className="faq group rounded-2xl border border-line bg-panel px-5 open:border-brand/50">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[17px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                {item.q}
                <span aria-hidden className="text-2xl leading-none text-brand-soft transition-transform duration-300 group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="pb-5 text-[15px] leading-relaxed text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
