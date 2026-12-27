import type { Metadata } from "next";
import PageShell from "@/components/PageShell";
import LegalText from "@/components/LegalText";

export const metadata: Metadata = {
  title: "Privacy · ELAH APACT",
  description: "What APACT collects about website owners and about the visitors of the websites that use it.",
  alternates: { canonical: "/privacy" },
};

const SECTIONS = [
  {
    title: "Website owners (account holders)",
    body: (
      <p>
        Your email address, your plan, when you accepted these terms, the websites you connected (their name and
        address), and which paid plans you asked to hear about. We use them to run your account and to email you sign-in
        links, alerts, notices about your websites and news about your plan. We don’t sell them.
      </p>
    ),
  },
  {
    title: "Newsletter and demo requests",
    body: (
      <p>
        If you subscribe to our newsletter, we collect your email address and your consent, and use them to send the
        newsletter. If you request a demo, we collect your name, work email and company, and your role and notes if you add
        them, and use them to arrange and hold the demo. These are kept in ELAH’s own internal dashboard, hosted on Vercel.
        We keep them until you ask us to delete them or unsubscribe. To do either, write to the address under “Your
        rights”.
      </p>
    ),
  },
  {
    title: "ELAH Monitor",
    body: (
      <p>
        ELAH Monitor is the dashboard where website owners see their agent reports and set rules. It runs on Vercel in
        Dublin (EU). It keeps your settings and rules, and a record of changes and alerts for about 13 months. It emails you
        alerts, which you can turn off in Settings. If you add a webhook or an API token, data about your sites goes where
        you send it. If you ask its assistant a question, your question, your site names, your rules and visit counts are
        sent to an outside AI provider, Experiential Labs, to write the answer.
      </p>
    ),
  },
  {
    title: "Visitors of websites that use APACT",
    body: (
      <>
        <p>
          On a website that uses APACT, we receive what the visitor’s browser does on that site: the pages and link and
          form-field <em>names</em> it uses, counts and timings of clicks, key presses and pointer movement, and how
          decision buttons were pressed. We never receive what a visitor types into a field.
        </p>
        <p>
          We also see the browser’s user agent, the time zone and country its connection comes from, a TLS fingerprint, any
          signature an AI agent sends to identify itself, and, if the website sends it, its bot manager’s score. We don’t
          store IP addresses. In the part of a link after the question mark, values that look like email addresses, secrets
          or long numbers are removed before anything is kept. The page address before it is kept as it is.
        </p>
        <p>
          We also receive technical details about the browser and device: operating system, browser brand, graphics card,
          processor count, memory, screen and window size, touch support, number of languages, and signs that an automation
          tool is running. We use them to tell people from automated agents.
        </p>
        <p>
          On phones and tablets we also receive counts and averages of how the screen is touched, such as tap length, swipe
          speed and touch size. We do not receive the path of a finger or use motion sensors.
        </p>
        <p>
          From this we produce a summary of each visit for the website owner: whether the visitor was likely a person or an
          agent, and for agents their task, loyalty, honesty and who made each decision. For these
          visitors the website owner decides why APACT is used, and ELAH processes the data for them.
        </p>
        <p>
          Websites that install APACT on their server also send us some requests that never ran our script, such as requests
          from AI agents and tools: the page path with sensitive parts removed, the country, the agent or tool name if it
          gives one, signs of why it looks automated, whether it was blocked, and a short-lived visit identifier.
        </p>
        <p>
          Part of our analysis is experimental: we record its result to check its accuracy, but it doesn’t change how a
          visitor is treated.
        </p>
      </>
    ),
  },
  {
    title: "Where it is processed",
    body: (
      <p>
        APACT runs on Vercel in Frankfurt (EU), and account and visit data is stored in a Supabase Postgres database in
        Ireland (EU). Sign-in and alert emails are sent through Resend, from its Ireland region. The Cloudflare Worker runs in the website owner’s own
        Cloudflare account. We keep backups for 14 days, on an encrypted ELAH computer and, encrypted, in a private GitHub
        repository. GitHub may store them outside the EU.
      </p>
    ),
  },
  {
    title: "How long we keep it",
    body: (
      <p>
        We delete visit data from customers’ websites 90 days after the visit. Totals that don’t describe individual visits
        may be kept for about 13 months. We may keep visits to ELAH’s own test websites longer, for research.
      </p>
    ),
  },
  {
    title: "Cookies",
    body: (
      <>
        <p>
          APACT sets only cookies it needs to work: a signed sign-in cookie for account holders, and short-lived signed
          cookies (five to thirty minutes) on the visited website that carry one visit’s state and its signed result. No
          advertising or analytics cookies.
        </p>
        <p>
          If you switch between light and dark, we save that choice in a cookie (<code>elah_theme</code>) for one year.
        </p>
        <p>
          In the browser tab’s own storage, APACT also keeps a random value, used for up to a minute to recognise messages
          from the same visit, and a count of the reports it has sent, used for up to 30 minutes. Both are cleared when the
          tab is closed.
        </p>
      </>
    ),
  },
  {
    title: "Your rights",
    body: (
      <p>
        You can ask to see, correct or delete your account data, and visitors can ask the website they visited, or us, about
        visit data. Write to <a href="mailto:hello@elahsecurity.com" className="text-brand-soft underline underline-offset-2">hello@elahsecurity.com</a>.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <PageShell eyebrow="Privacy" title="APACT privacy notice" lead="Last updated 27 December 2026.">
      <LegalText sections={SECTIONS} />
    </PageShell>
  );
}
