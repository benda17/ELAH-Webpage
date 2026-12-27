"use client";

import { useEffect, useRef, useState } from "react";
import Logo from "./Logo";
import ThemeSwitch from "./ThemeSwitch";
import { LOGIN_URL, SIGNUP_URL, XRAY_URL } from "@/lib/links";

const LINKS = [
  { href: "/#apact", label: "APACT" },
  // { href: "/#flow", label: "How it works" }, // hidden with the "How ELAH works" section
  { href: "/#visit", label: "How it works" },
  { href: "/#live", label: "Live demos" },
];

export default function Navigation() {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <nav aria-label="Main" className="fixed inset-x-0 top-0 z-50 px-4 pt-3">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 rounded-full border border-line bg-nav-bg py-2 pl-5 pr-2.5 shadow-card backdrop-blur-[18px]">
        <a href="/" className="flex items-center" onClick={() => setOpen(false)}>
          <Logo size="sm" />
        </a>

        <div className="hidden items-center gap-0.5 lg:flex xl:gap-1">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className={`${link.href === "/#apact" ? "hidden xl:inline-block " : ""}whitespace-nowrap rounded-full px-[9px] py-[7px] xl:px-[13px] text-[13.5px] font-medium text-muted transition hover:text-ink`}>
              {link.label}
            </a>
          ))}
          <a href={XRAY_URL} className="whitespace-nowrap rounded-full px-[9px] py-[7px] xl:px-[13px] text-[13.5px] font-medium text-muted transition hover:text-ink">
            Scan your page for agents
          </a>
          <a href={LOGIN_URL} className="whitespace-nowrap rounded-full px-[9px] py-[7px] xl:px-[13px] text-[13.5px] font-medium text-muted transition hover:text-ink">
            Sign in
          </a>
          <ThemeSwitch className="ml-2" />
          <a href={SIGNUP_URL} className="ml-2 whitespace-nowrap rounded-full border border-line-2 px-[14px] py-1.5 text-[13px] font-semibold text-ink-2 transition hover:text-ink">
            Start free
          </a>
          <a
            href="/demo"
            className="ml-2 whitespace-nowrap rounded-full bg-button px-[14px] py-1.5 text-[13px] font-semibold text-white shadow-button transition hover:bg-brand-hover"
          >
            Become a design partner
          </a>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
        <ThemeSwitch />
        <button
          ref={toggleRef}
          type="button"
          className="mono rounded-full px-3 py-2 text-[11px] uppercase tracking-[0.16em] text-muted"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-menu"
        >
          {open ? "Close" : "Menu"}
        </button>
        </div>
      </div>

      {open ? (
        <div id="mobile-menu" className="mx-auto mt-2 max-w-[1200px] rounded-[22px] border border-line-2 bg-panel-2 px-6 py-5 shadow-card lg:hidden">
          <div className="flex flex-col gap-4">
            {LINKS.map((link) => (
              <a key={link.href} href={link.href} className="text-sm text-ink-2" onClick={() => setOpen(false)}>
                {link.label}
              </a>
            ))}
            <a href={XRAY_URL} className="text-sm text-ink-2" onClick={() => setOpen(false)}>
              Scan your page for agents
            </a>
            <a href={LOGIN_URL} className="text-sm text-ink-2" onClick={() => setOpen(false)}>
              Sign in
            </a>
            <a href={SIGNUP_URL} className="text-sm font-semibold text-brand-soft" onClick={() => setOpen(false)}>
              Start free
            </a>
            <a href="/demo" className="text-sm font-semibold text-brand-soft" onClick={() => setOpen(false)}>
              Become a design partner
            </a>
          </div>
        </div>
      ) : null}
    </nav>
  );
}
