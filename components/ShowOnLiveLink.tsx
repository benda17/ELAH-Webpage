"use client";

import { useEffect, useState, type ReactNode } from "react";

// The live demos stay out of sight until a visitor asks for them: pressing "Live demos" in the menu (or the same
// link in the footer), or arriving on a /#live link. The section is hidden, not removed, so it opens in place.
export default function ShowOnLiveLink({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Show it, then scroll to it once it has been laid out (a hidden section cannot be scrolled to).
    const show = () => {
      setOpen(true);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const section = document.getElementById("live");
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          section?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
          section?.focus({ preventScroll: true });
        }),
      );
    };
    const onHash = () => {
      if (window.location.hash === "#live") show();
    };
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a");
      if (link?.getAttribute("href")?.endsWith("#live")) show();
    };

    onHash();
    window.addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return <div hidden={!open}>{children}</div>;
}
