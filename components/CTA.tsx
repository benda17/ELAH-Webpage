import Logo from "./Logo";
import Reveal from "./Reveal";
import Magnet from "./reactbits/Magnet";

export default function CTA() {
  return (
    <section id="cta" className="relative overflow-hidden border-t border-line px-6 pb-10 pt-28 sm:pt-32">
      <div className="mx-auto max-w-[1200px]">
        <Reveal className="noise relative overflow-hidden rounded-[36px] border border-brand/30 bg-panel">
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-0 h-[640px] w-[640px] -translate-x-1/2 rounded-full blur-3xl"
            style={{ background: "radial-gradient(circle, rgb(16 134 252 / var(--hero-glow)), transparent 62%)" }}
          />
          <div aria-hidden className="grid-fade pointer-events-none absolute inset-0" />
          <div className="relative flex flex-col items-center px-7 py-16 text-center sm:px-14 sm:py-20 lg:py-24">
            <h2 className="max-w-3xl text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-6xl">
              Become a design partner.
            </h2>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-muted">
              We put APACT on your site with you and read the first agent report together.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Magnet padding={70} magnetStrength={4}>
              <a
                href="/demo"
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-button px-7 py-3.5 text-[15px] font-semibold text-white shadow-button transition-colors hover:bg-brand-hover"
              >
                Talk to ELAH
                <span aria-hidden className="transition group-hover:translate-x-0.5">→</span>
              </a>
              </Magnet>
            </div>
          </div>
        </Reveal>
      </div>
      <footer className="mx-auto mt-16 flex max-w-[1200px] flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <Logo size="sm" />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-dim">
          <a href="/#live" className="py-1 hover:text-ink">Live demos</a>
          <a href="/#faq" className="py-1 hover:text-ink">Questions</a>
          <a href="/demo" className="py-1 hover:text-ink">Design partners</a>
          <a href="/terms" className="py-1 hover:text-ink">Beta terms</a>
          <a href="/privacy" className="py-1 hover:text-ink">Privacy</a>
        </nav>
      </footer>
    </section>
  );
}
