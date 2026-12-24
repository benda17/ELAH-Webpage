"use client";

import { FormEvent, useRef, useState } from "react";
import { landingApiUrl } from "@/lib/landing-api";

export default function HeroNewsletterForm() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "ok" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [needsConsent, setNeedsConsent] = useState(false);
  const consentRef = useRef<HTMLInputElement>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    if (!consent) {
      setStatus("error");
      setMessage("Check the box to confirm you want the ELAH weekly newsletter by email.");
      setNeedsConsent(true);
      consentRef.current?.focus();
      return;
    }

    setStatus("saving");
    const subscribeUrl = landingApiUrl(
      process.env.NEXT_PUBLIC_NEWSLETTER_SUBSCRIBE_URL,
      "/api/newsletter/subscribe",
    );
    try {
      const res = await fetch(subscribeUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent: true, source: "hero" }),
      });
      let data: {
        ok?: boolean;
        error?: string;
        alreadySubscribed?: boolean;
      } = {};
      try {
        data = (await res.json()) as typeof data;
      } catch {
        setStatus("error");
        setMessage("Could not subscribe. Try again later.");
        return;
      }
      if (!res.ok || !data.ok) {
        setStatus("error");
        setMessage(data.error ?? "Could not subscribe. Try again later.");
        return;
      }
      setStatus("ok");
      setMessage(
        data.alreadySubscribed
          ? "You are already on the list."
          : "You are on the list. We will only email if you opted in.",
      );
      setEmail("");
      setConsent(false);
    } catch {
      setStatus("error");
      setMessage(
        subscribeUrl.includes("localhost")
          ? "Could not reach the newsletter API. Locally the founder dashboard must be running on port 3001."
          : "Could not reach the newsletter API. Please try again later.",
      );
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 max-w-lg space-y-3">
      <p className="mono text-[10px] uppercase tracking-[0.16em] text-dim">
        Weekly Newsletter
      </p>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <label className="sr-only" htmlFor="hero-newsletter-email">
          Email
        </label>
        <input
          id="hero-newsletter-email"
          type="email"
          name="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          className="min-h-[48px] flex-1 rounded-full border border-line-2 bg-ov/[0.04] px-5 text-[15px] text-ink outline-none placeholder:text-dim focus:border-brand"
        />
        <button
          type="submit"
          data-elah-decision="data_sharing"
          disabled={status === "saving"}
          className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-line-2 bg-ov/[0.06] px-6 text-[15px] font-medium text-ink transition hover:border-dim hover:bg-ov/[0.09] disabled:opacity-50"
        >
          {status === "saving" ? "Saving…" : "Subscribe"}
        </button>
      </div>
      <label className="flex items-start gap-2.5 text-[13px] leading-snug text-muted">
        <input
          ref={consentRef}
          type="checkbox"
          checked={consent}
          aria-invalid={needsConsent || undefined}
          aria-describedby={needsConsent ? "hero-newsletter-message" : undefined}
          onChange={(e) => {
            setConsent(e.target.checked);
            setNeedsConsent(false);
          }}
          className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
        />
        <span>
          I agree to receive the ELAH weekly newsletter by email. Required to join
          the list — we will not add you without this.
        </span>
      </label>
      {/* Always in the page, so screen readers hear the message when it appears. */}
      <p
        id="hero-newsletter-message"
        role="status"
        className={`text-[13px] empty:hidden ${status === "ok" ? "text-ok-ink" : "text-bad-ink"}`}
      >
        {message}
      </p>
    </form>
  );
}
