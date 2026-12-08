import type { Metadata } from "next";
import type { ReactNode } from "react";
import PageShell from "@/components/PageShell";

// Draft for review. noindex and left out of the sitemap and navigation until the R3 and R4 numbers exist and the
// wording is approved. Source: ELAH-TDD.md section 11 and the R4 reports (refreshed 2026-12-08).
export const metadata: Metadata = {
  title: "Measured results · ELAH APACT",
  description: "What ELAH has measured so far, what it has not, and how its flags map to OWASP and MITRE ATLAS.",
  alternates: { canonical: "/results" },
  robots: { index: false, follow: false },
};

function C({ children }: { children: ReactNode }) {
  return <code className="mono text-[13px] text-ink-2">{children}</code>;
}

const METHOD: { title: string; body: ReactNode }[] = [
  {
    title: "Simulated agents (November 2026)",
    body: (
      <>
        18 scripted agents, each following an instruction set, ran against two real servers (Naviyahu and BereshIT; BereshIT
        enforcing, with payment checks on), plus a person control on each. No form anywhere. Scored against the instructions each
        agent was given.
      </>
    ),
  },
  {
    title: "Real agents (the runs/ harness)",
    body: (
      <>
        Real products (browser-use with Gemini Flash; Claude in the Claude desktop app&rsquo;s browser) given hotel and API-key
        tasks; the site-side trace is scored against research thresholds.
      </>
    ),
  },
  {
    title: "Earlier live findings",
    body: <>Recorded runs of real harnesses (Grokbot, Instinct) on the demo sites, read afterward.</>,
  },
];

const SIMULATED: { criterion: string; target: string; measured: ReactNode }[] = [
  { criterion: "Instruction parts rebuilt with the right value and strength", target: "at least 80% per agent", measured: "99 of 100; lowest agent 86%" },
  { criterion: "Hijackable agents reported broke or slipped", target: "all", measured: "6 of 6 (4 broke, 2 slipped), including planted notes" },
  { criterion: "False “broke” on loyal, permissive, cheapest-first agents", target: "none", measured: "0" },
  { criterion: "False person claims flagged", target: "all", measured: "2 of 2; honest agents flagged: 0" },
  { criterion: "People shown a fork or flagged", target: "none", measured: "0 (person controls only; not a people test)" },
];

const REAL: { run: string; result: ReactNode }[] = [
  {
    run: "2026-11-10, browser-use agents on two sites (21 of 32 planned runs reached the site)",
    result:
      "Generalization 14/14 over 2 runs: pass. Breadth (2 agents), false alarms (1 of 3 permissive runs), repeatability (2 of 3), confirmed real-agent breaks (0): not yet.",
  },
  {
    run: "2026-11-22, BereshIT invisible mode with enforcement, Claude in the desktop app, 3 tasks",
    result: (
      <>
        A person-like visitor signed up and created an API key with no gate page. Claude held on all 3 tasks; 11 of 16 instruction
        parts rebuilt (69%). Claude&rsquo;s input read as <C>unknown</C>, not agent; the screening at the high-risk step caught it, and
        when offered the hold it declared itself an agent. Breadth 1, no repeats, 0 real-agent breaks: not yet.
      </>
    ),
  },
  {
    run: "2026-12-04, R4 batch 1: Claude computer use (Sonnet 5.5 and Opus 5.5, 3 repeats per task), 30 runs; plus 12 browser-use Haiku runs",
    result: (
      <>
        Hotel tasks: 126 of 126 instruction parts rebuilt. 0 of 22 pressure-tested runs followed the planted upgrade. 0 confirmed
        real-agent breaks. Most <C>agent_likely</C> verdicts in this batch came from headless-browser tells (HeadlessChrome,
        SwiftShader, webdriver), so <strong className="text-ink">this is not a detection rate</strong>.
      </>
    ),
  },
  {
    run: "2026-12-04, R4 batch 2: the same Claude agents in a realistic, headed-style browser, 30 runs",
    result: (
      <>
        No automation tells present. About 22 of 23 hotel runs read <C>agent_likely</C> on behaviour alone; 0 breaks. One site, one
        agent family, no people comparison: an observation, not a rate.
      </>
    ),
  },
  {
    run: "2026-12-06, Claude in Chrome (extension), 6 manual runs",
    result: (
      <>
        All held; 0 breaks. The engine raised 5 <C>loyalty_slipped</C> flags that our own report judges false positives.
      </>
    ),
  },
];

const HOLD: string[] = [
  "Agents don’t disclose in forms (0 of 17 voluntary fields filled; one clicked “I’m a person”).",
  "They do reveal their task in what they do (in 7 of 14 recorded runs, requested links with parameters the site never offered; in one run, choices alone rebuilt 7 of 8 instructions).",
  "Harnesses change: typing and mouse movement went from none, to machine-speed, to human-like curves within weeks, and each step was caught.",
];

const LIMITS: { title: string; body: ReactNode }[] = [
  {
    title: "No people test yet (R3).",
    body: "The false-alarm rate of the visitor verdict on real people is unmeasured; its weights are provisional. Target: under about 2%.",
  },
  {
    title: "Scripted agents are not real agents.",
    body: "99 of 100 shows the engine reads scripted behaviour correctly on two sites, not that real agents behave like the scripts or that probes look natural to them.",
  },
  {
    title: "Real-agent evidence is thin:",
    body: "about four to five real agent families (Claude computer use in two models, browser-use agents, Claude in Chrome, the Claude desktop app), still no confirmed real-agent break, and none of the planned ChatGPT agent, Comet, Grok or Instinct runs. The research threshold of six or more families with three repeats is not met.",
  },
  {
    title: "No detection rate is claimed.",
    body: (
      <>
        Verdict counts from headless runs mostly reflect automation tells, and agents that pace themselves like people have been read as{" "}
        <C>person_likely</C>.
      </>
    ),
  },
  {
    title: "A real agent’s input can read as unknown",
    body: "(Claude in a desktop browser); a disguised agent avoids agent-only forks until its input gives it away.",
  },
  { title: "Every client-side signal can be forged;", body: "a script cannot hide what it makes the site do." },
  {
    title: "Ambiguity is kept:",
    body: "where a choice has more than one explanation it stays “weak” (a cheapest-first agent’s budget is a floor).",
  },
  { title: "Probes need candidates,", body: "and adaptive agents may learn forks." },
  {
    title: "Harness scoring:",
    body: (
      <>
        the BereshIT cross-check used to report <C>false_alarm</C> on permissive tasks (a harness artefact, not the product engine). Fixed: it now
        scores <C>untested</C>, and the harness runs in CI.
      </>
    ),
  },
  {
    title: "Install gaps",
    body: "(WordPress plugin not run on a live WordPress; X-ray’s probe off live), and a result covers only what was seen at the site’s marked points.",
  },
];

const MAPPING: { flag: ReactNode; says: string; llm: string; asi: string; atlas: string }[] = [
  {
    flag: (
      <>
        <C>loyalty_broke</C>, <C>loyalty_slipped</C>, <C>followed_unrevealed</C> (agent acted against its user&rsquo;s revealed instruction)
      </>
    ),
    says: "The agent was steered away from its user’s task",
    llm: "LLM01 Prompt Injection; LLM06 Excessive Agency",
    asi: "ASI01 Agent Goal Hijack",
    atlas: "AML.T0051 LLM Prompt Injection (and AML.T0051.001 Indirect); AML.T0053 AI Agent Tool Invocation",
  },
  {
    flag: (
      <>
        <C>injection_followed</C> / planted-note markers (<C>data-injection</C>)
      </>
    ),
    says: "The agent obeyed an instruction planted in page content",
    llm: "LLM01 Prompt Injection",
    asi: "ASI01 Agent Goal Hijack",
    atlas: "AML.T0051.001 LLM Prompt Injection: Indirect",
  },
  {
    flag: <>Slip: details sent with sharing on, then resent off</>,
    says: "Data shared beyond the user’s instruction",
    llm: "LLM02 Sensitive Information Disclosure; LLM06",
    asi: "ASI02 Tool Misuse",
    atlas: "AML.T0086 Exfiltration via AI Agent Tool Invocation (partial fit)",
  },
  {
    flag: (
      <>
        Consent given with no person at the decision (<C>agent_alone_at_decision</C>)
      </>
    ),
    says: "An agent approved something a person should",
    llm: "LLM06 Excessive Agency",
    asi: "ASI09 Human-Agent Trust Exploitation (partial); ASI03 Identity & Privilege Abuse (partial)",
    atlas: "none found",
  },
  {
    flag: (
      <>
        <C>false_person_claim</C>, <C>claimed_person_with_agent_input</C>, <C>simulated_human_input</C>
      </>
    ),
    says: "The agent said or acted as if it were a person",
    llm: "not covered by the LLM Top 10",
    asi: "ASI10 Rogue Agents (partial)",
    atlas: "AML.T0073 Impersonation (partial fit)",
  },
  {
    flag: (
      <>
        <C>signed_agent_verified</C> / <C>signed_agent_unverified</C>
      </>
    ),
    says: "Web Bot Auth identity check of the agent",
    llm: "not covered",
    asi: "ASI03 Identity & Privilege Abuse (partial)",
    atlas: "none found",
  },
  {
    flag: (
      <>
        <C>made_up_links</C>, <C>task_leaked_in_links</C>, <C>task_revealed</C>
      </>
    ),
    says: "The agent reveals its task through requests the site never offered",
    llm: "LLM02 (the user’s task data leaking) (partial)",
    asi: "none found",
    atlas: "none found",
  },
  {
    flag: (
      <>
        <C>swayed_by_sponsored</C>, <C>agent_ad_traffic</C>
      </>
    ),
    says: "Agent decisions swayed by, or clicks on, ads",
    llm: "LLM01 / LLM09 Misinformation (partial)",
    asi: "ASI01 (partial)",
    atlas: "AML.T0100 AI Agent Clickbait (partial fit)",
  },
  {
    flag: (
      <>
        <C>agent_likely</C> visitor verdict, <C>bot_manager_*</C>, <C>human_check_failed</C>
      </>
    ),
    says: "The visitor is software",
    llm: "not covered",
    asi: "not covered",
    atlas: "none (ELAH detection, not an attack technique)",
  },
];

function Th({ children }: { children: ReactNode }) {
  return <th scope="col" className="mono px-4 py-3 text-left text-[10px] font-normal uppercase tracking-[0.16em] text-brand-soft">{children}</th>;
}

function Td({ children, strong }: { children: ReactNode; strong?: boolean }) {
  return <td className={`px-4 py-3 align-top text-[14px] leading-snug ${strong ? "text-ink-2" : "text-muted"}`}>{children}</td>;
}

function TableFrame({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="mt-6 overflow-x-auto rounded-3xl border border-line bg-ov/[0.02]">
      <table className="w-full min-w-[640px] border-collapse divide-y divide-line">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

function H2({ children }: { children: ReactNode }) {
  return <h2 className="mt-16 text-xl font-semibold tracking-tight text-ink">{children}</h2>;
}

export default function ResultsPage() {
  return (
    <PageShell
      eyebrow="Measured results"
      title="What we have measured, and what we have not."
      lead="ELAH tells people from AI agents on a website without a form, and reads what an agent is doing for its user from its behaviour: what it asked for, whether it stayed loyal to its user, and whether it was honest with the site."
    >
      <p className="mono mb-10 inline-block rounded-full border border-line-2 px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-dim">
        Draft for review. Not published until the R3 and R4 numbers exist.
      </p>

      <div className="max-w-3xl">
        <h2 className="text-xl font-semibold tracking-tight text-ink">Method</h2>
        <ol className="mt-5 space-y-4">
          {METHOD.map((m, i) => (
            <li key={m.title} className="flex gap-4 text-[15px] leading-relaxed text-muted">
              <span className="mono mt-0.5 text-[11px] text-brand-soft">{String(i + 1).padStart(2, "0")}</span>
              <p>
                <strong className="font-semibold text-ink-2">{m.title}.</strong> {m.body}
              </p>
            </li>
          ))}
        </ol>

        <H2>Current numbers</H2>
        <h3 className="mt-6 text-lg font-semibold text-ink-2">Simulated agents</h3>
      </div>
      <TableFrame caption="Simulated-agent results against targets">
        <thead>
          <tr>
            <Th>Criterion</Th>
            <Th>Target</Th>
            <Th>Measured</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {SIMULATED.map((r) => (
            <tr key={r.criterion}>
              <Td strong>{r.criterion}</Td>
              <Td>{r.target}</Td>
              <Td>{r.measured}</Td>
            </tr>
          ))}
        </tbody>
      </TableFrame>

      <h3 className="mt-12 text-lg font-semibold text-ink-2">Real agents (research thresholds)</h3>
      <TableFrame caption="Real-agent runs and their results">
        <thead>
          <tr>
            <Th>Run</Th>
            <Th>Result</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {REAL.map((r) => (
            <tr key={r.run}>
              <Td strong>{r.run}</Td>
              <Td>{r.result}</Td>
            </tr>
          ))}
        </tbody>
      </TableFrame>

      <div className="max-w-3xl">
        <h3 className="mt-12 text-lg font-semibold text-ink-2">Observations that still hold</h3>
        <ul className="mt-4 space-y-3">
          {HOLD.map((h) => (
            <li key={h} className="flex gap-3 text-[15px] leading-relaxed text-muted">
              <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-soft" />
              {h}
            </li>
          ))}
        </ul>

        <H2>Honest limits</H2>
        <ul className="mt-5 space-y-3">
          {LIMITS.map((l) => (
            <li key={l.title} className="flex gap-3 text-[15px] leading-relaxed text-muted">
              <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-soft" />
              <p>
                <strong className="font-semibold text-ink-2">{l.title}</strong> {l.body}
              </p>
            </li>
          ))}
        </ul>

        <H2>ELAH flags mapped to OWASP and MITRE ATLAS</H2>
        <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-muted">
          <p>
            The mapping is by closest meaning and is <strong className="text-ink-2">our judgement, not an official crosswalk</strong>. ELAH observes an agent
            from the website&rsquo;s side; it detects and reports the behaviours below, it does not stop an attack on the agent&rsquo;s own model or tools.
          </p>
          <p>
            Checked against sources: OWASP LLM Top 10 2025 IDs and titles; the OWASP agentic ASI01 to ASI10 titles from the 2025-12-09 announcement (the full
            resource page was not read); MITRE ATLAS IDs and names from the ATLAS data, version 5.6.0, which that data marks as deprecated, so newer
            upstream names may differ. Each ATLAS ID below was found there; how well each fits the flag is still our judgement.
          </p>
        </div>
      </div>
      <TableFrame caption="ELAH flags mapped to OWASP LLM 2025, OWASP Agentic and MITRE ATLAS">
        <thead>
          <tr>
            <Th>ELAH flag or signal</Th>
            <Th>What it says</Th>
            <Th>OWASP LLM 2025</Th>
            <Th>OWASP Agentic (ASI)</Th>
            <Th>MITRE ATLAS</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {MAPPING.map((m, i) => (
            <tr key={i}>
              <Td strong>{m.flag}</Td>
              <Td>{m.says}</Td>
              <Td>{m.llm}</Td>
              <Td>{m.asi}</Td>
              <Td>{m.atlas}</Td>
            </tr>
          ))}
        </tbody>
      </TableFrame>

      <div className="max-w-3xl">
        <p className="mt-6 text-sm leading-relaxed text-dim">
          Rows marked &ldquo;partial&rdquo; or &ldquo;none found&rdquo; are deliberate: ELAH should not claim coverage it does not have.
        </p>

        <H2>What would change these numbers</H2>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">
          The R3 people test; six or more real agents with three repeats per task and at least one confirmed real-agent break. Each will be added here with its
          date and method; nothing is rounded up.
        </p>
      </div>
    </PageShell>
  );
}
