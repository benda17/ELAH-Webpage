import type { Metadata } from "next";
import Navigation from "@/components/Navigation";
import DemoRequestForm from "@/components/DemoRequestForm";

export const metadata: Metadata = {
  title: "Talk to ELAH",
  description:
    "Walk through APACT on your own site: what AI agents are doing there, and whether they stay loyal to their users.",
  alternates: { canonical: "/demo" },
};

const POINTS = [
  {
    title: "Your own traffic",
    body: "We put APACT on your site with you and read the first agent report together.",
  },
  {
    title: "You decide",
    body: "ELAH reports each agent's task, loyalty and honesty. Your policy allows it, checks it, or asks a person to confirm.",
  },
];

export default function DemoPage() {
  return (
    <main className="min-h-screen">
      <Navigation />
      <div id="content" tabIndex={-1} />
      <section className="relative overflow-hidden px-6 pb-24 pt-28">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 50% at 85% 10%, rgb(16 134 252 / var(--glow-a)), transparent 55%)",
          }}
        />
        <div className="relative z-10 mx-auto w-full max-w-[560px]">
          <div className="rounded-3xl border border-line-2 bg-sunk p-6 sm:p-8">
            <p className="mono text-[11px] uppercase tracking-[0.22em] text-brand-soft">Talk to ELAH</p>
            <h1 className="mt-2 mb-6 text-2xl font-semibold text-ink">Book a walkthrough</h1>
            <DemoRequestForm />
          </div>
          <ul className="mt-8 space-y-3 px-2 text-center">
            {POINTS.map((point) => (
              <li key={point.title} className="text-[14px] leading-relaxed text-muted">
                <span className="font-medium text-ink">{point.title}.</span> {point.body}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
