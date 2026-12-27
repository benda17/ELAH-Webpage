// /llms.txt (llmstxt.org). Every claim here comes from the site's own copy; no pricing.
export const dynamic = "force-static";

const BODY = `# ELAH

> ELAH makes APACT, a gate that tells your website what each AI agent was asked to do, whether it stayed loyal to its user, and whether it was honest. Agents are asked no questions. Most people see nothing; on sites that add the screening step, a person may be asked to press and hold a button. APACT is a free beta.

APACT replaces "Are you human?" with "What was this agent asked to do, and is it still doing that?". It lets loyal agents through and holds the ones that break their task. It reports signed evidence to your site, and your policy decides.

## Product

- [ELAH APACT](https://www.elahsecurity.com/): what APACT checks (person or agent, the rebuilt task, loyalty under pressure, honesty, who decided, your policy) and how it works
- [Sign up for APACT](https://gate.elahsecurity.com/signup): connect your website and read reports
- [Become a design partner](https://www.elahsecurity.com/demo): request a demo
- [ELAH Agent X-ray](https://xray.elahsecurity.com): scan a page for how AI agents see it

## Live demos

- [Naviyahu, a booking demo site running APACT](https://naviyahu.elahsecurity.com)
- [CRM demo site running APACT](https://crm.elahsecurity.com)

## Policies

- [Beta terms](https://www.elahsecurity.com/terms): the terms for using APACT during the free beta
- [Privacy](https://www.elahsecurity.com/privacy)

## Contact and status

- [hello@elahsecurity.com](mailto:hello@elahsecurity.com): questions about the terms or your data
- [Status page](https://status.elahsecurity.com)
`;

export function GET() {
  return new Response(BODY, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
