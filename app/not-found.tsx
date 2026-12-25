import type { Metadata } from "next";
import PageShell from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Page not found · ELAH",
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

export default function NotFound() {
  return (
    <PageShell eyebrow="404" title="We couldn't find that page." lead="The address may be mistyped, or the page has moved.">
      <a
        href="/"
        className="inline-flex items-center justify-center rounded-full bg-button px-7 py-3.5 text-[15px] font-semibold text-white shadow-button transition hover:bg-brand-hover"
      >
        Go to the home page
      </a>
    </PageShell>
  );
}
