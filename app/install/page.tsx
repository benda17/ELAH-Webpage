import type { Metadata } from "next";
import type { ReactNode } from "react";
import InstallVideo from "@/components/InstallVideo";
import PageShell from "@/components/PageShell";
import { GATE_URL, SIGNUP_URL } from "@/lib/links";

export const metadata: Metadata = {
  title: "Install · ELAH APACT",
  description: "Put APACT on your website: start with one script tag, then add server-side protection on Cloudflare, WordPress, Node or Python.",
  alternates: { canonical: "/install" },
};

// Mirrors integrations/INSTALL.md in the product repository. The dashboard has the exact steps, with the owner's values.
type Step = { title: string; body: ReactNode };

const SCRIPT_TAG = `<script src="${GATE_URL}/static/elah.js" data-site="YOUR-SITE-ID" data-gate="${GATE_URL}" defer></script>`;

const START: Step[] = [
  {
    title: "Connect your website",
    body: (
      <>
        <a href={SIGNUP_URL} className="text-brand-soft underline underline-offset-2">Sign up</a> and connect your website.
        Your dashboard shows your install token and the steps for your host only, with your own values filled in.
      </>
    ),
  },
  {
    title: "Add one script tag",
    body: (
      <>
        Paste it before <code className="mono">{"</body>"}</code> on every page, for example in your site builder&apos;s
        custom code box:
        <code className="mono mt-3 block whitespace-pre-wrap break-all rounded-xl border border-line bg-sunk p-3 text-[12px] leading-relaxed text-ink-2">
          {SCRIPT_TAG}
        </code>
      </>
    ),
  },
  {
    title: "Prove the website is yours",
    body: (
      <>
        With the script tag alone, add the DNS TXT record <code className="mono text-brand-soft">_elah.your-address</code>{" "}
        with the value your site&apos;s page shows. With a server-side install, ELAH checks{" "}
        <code className="mono">/elah/healthz</code> instead. Nothing works until your site is verified.
      </>
    ),
  },
];

const CLOUDFLARE: Step[] = [
  {
    title: "Create the Worker",
    body: (
      <>
        In Cloudflare: <strong className="text-ink">Workers &amp; Pages → Create → Worker</strong>. Name it{" "}
        <code className="mono text-brand-soft">elah</code>. Choose <strong className="text-ink">Edit code</strong>, paste
        ELAH&apos;s Worker from your dashboard, and <strong className="text-ink">Deploy</strong>.
      </>
    ),
  },
  {
    title: "Add your settings",
    body: (
      <>
        <strong className="text-ink">Settings → Variables and secrets</strong>:{" "}
        <code className="mono text-brand-soft">ELAH_GATE_URL</code> = <code className="mono">{GATE_URL}</code>, and{" "}
        <code className="mono text-brand-soft">ELAH_TOKEN</code> = your install token (starts{" "}
        <code className="mono">elahtk1.</code>). The token is a secret: press{" "}
        <strong className="text-ink">Encrypt</strong>.
      </>
    ),
  },
  {
    title: "Route your domain",
    body: (
      <>
        <strong className="text-ink">Settings → Domains &amp; Routes</strong>: add{" "}
        <code className="mono">yourdomain.com/*</code> and <code className="mono">www.yourdomain.com/*</code>. Only the
        address you connected counts: let the other one redirect to it, or connect it as its own website.
      </>
    ),
  },
  {
    title: "Check it",
    body: (
      <>
        Open <code className="mono">https://yourdomain.com/elah/healthz</code>. It should say{" "}
        <code className="mono">{`{"ok":true,"site":"…"}`}</code>. Your site&apos;s page in the dashboard checks by itself; if
        it hasn&apos;t turned verified, press <strong className="text-ink">Check again</strong>.
      </>
    ),
  },
];

function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {steps.map((step, i) => (
        <li key={step.title} className="glass flex gap-4 rounded-2xl p-5 sm:gap-5 sm:p-6">
          <span className="mono flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand/60 bg-panel text-sm text-brand-soft">
            {String(i + 1).padStart(2, "0")}
          </span>
          <div className="min-w-0 flex-1 break-words">
            <h3 className="text-lg font-semibold tracking-tight text-ink">{step.title}</h3>
            <div className="mt-1.5 text-[15px] leading-relaxed text-muted">{step.body}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function InstallPage() {
  return (
    <PageShell
      eyebrow="Install"
      title="Start with one line. Add server protection when you need it."
      lead="The default is one script tag, about two minutes. Cloudflare, WordPress, Node and Python installs can also block and hold agents on your server. Most people see nothing, and if ELAH is down they are not stopped."
    >
      <InstallVideo />
      <h2 className="mb-5 mt-14 text-lg font-semibold tracking-tight text-ink">Start with the script tag</h2>
      <Steps steps={START} />
      <p className="mt-4 max-w-3xl text-[15px] leading-relaxed text-muted">
        The script tag works in the browser only. It can&apos;t stop an agent that doesn&apos;t run JavaScript or that calls
        your server directly. For that, add server-side protection.
      </p>

      <h2 className="mb-2 mt-14 text-lg font-semibold tracking-tight text-ink">Server-side protection on Cloudflare</h2>
      <p className="mb-5 max-w-3xl text-[15px] leading-relaxed text-muted">
        No code on your site changes. On WordPress, Next.js, Node or Python, your dashboard shows the steps for your host.
      </p>
      <Steps steps={CLOUDFLARE} />
      <div className="mt-10 rounded-2xl border border-line bg-ov/[0.02] p-6">
        <h2 className="text-lg font-semibold tracking-tight text-ink">Optional: act on your policy at checkout</h2>
        <p className="mt-1.5 max-w-3xl text-[15px] leading-relaxed text-muted">
          Add <code className="mono">ELAH_ENFORCE</code> = <code className="mono">1</code>,{" "}
          <code className="mono">ELAH_WORKER_SECRET</code> = any long random text, and{" "}
          <code className="mono">ELAH_POINTS</code> = your checkout, for example{" "}
          <code className="mono">{`{"pay": "POST /checkout*"}`}</code>. Agents that broke their user&apos;s task, or claimed
          to be a person, are then held until their user confirms.
        </p>
      </div>
    </PageShell>
  );
}
