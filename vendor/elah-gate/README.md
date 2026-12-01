# @elah/gate: install ELAH on a Node or Next.js website

ELAH watches AI agents on your website and tells you, at the moments that matter (pay, sign up, change plan, export data), what the agent was told to do and whether a person approved the action. Every result is signed. Your server checks it with ELAH's public key, so there is no shared secret.

## Setup in four steps (Next.js)

1. **Install:** `npm install @elah/gate`. For now it isn't on npm: use `file:path/to/integrations/node` with `install-links=true` in `.npmrc`.
2. **Serve ELAH under your own address.** Create `app/elah/[...path]/route.js`:
   ```js
   import { createElahRoute } from "@elah/gate/next";
   export const { GET, POST } = createElahRoute({ gateUrl: process.env.ELAH_GATE_URL });
   export const dynamic = "force-dynamic";
   ```
3. **Add the site script to every page**, in `app/layout.js`:
   ```jsx
   import { elahScript } from "@elah/gate";
   <script {...elahScript(process.env.ELAH_SITE_ID)} defer></script>
   ```
   Then mark your decision buttons, for example `<button data-elah-decision="pay">`. Without a mark, submit buttons that say pay, buy, book, confirm, accept or agree are watched.
4. **Check the signals at the decision point**, in the route that handles the button:
   ```js
   import { cookies } from "next/headers";
   import { SIGNALS_COOKIE, readSignals } from "@elah/gate";
   const flow = await readSignals(GATE_URL, SITE_ID, (await cookies()).get(SIGNALS_COOKIE)?.value);
   // flow is null if missing, forged or expired. Otherwise:
   // flow.task_from_links  what the agent was told, from links it made up (budget, dates, plan...)
   // flow.decisions        who clicked at each decision: agent_alone_at_decision, person_at_decision, handed_to_person
   // flow.flags            short labels to log or act on
   ```
   Log `flow` with the action. Never let ELAH being unreachable break your flow: `readSignals` returns null.
5. **Get ELAH's recommendation** for that decision:
   ```js
   import { check } from "@elah/gate";
   const advice = check(flow, "pay", { screened });  // { action: "allow" | "screen" | "confirm", reasons: [...] }
   ```
   The default policy:

   | Visitor | Low-risk action | High-risk action (`HIGH_RISK`: pay, export, delete, API key...) |
   |---|---|---|
   | Looks like a person, or a person made this click | allow | allow |
   | Not enough evidence | allow | screen |
   | Looks like an agent | allow | screen; once screened, confirm |
   | Fakes human input | screen | screen |

   **screen:** send the visitor to the ELAH screening with `gateUrl()`, and mark the visit `screened` once `verifyReport` + `admitted` pass. In invisible mode, people pass it without seeing anything.

   **confirm:** ask your user to approve the action through your own channel (email, app). You decide; pass your own `highRisk` list or ignore the advice.

## Your agent rules: block an agent, or hold it at a decision

Set them in ELAH Monitor → Controls, per AI agent family. Every plan, Free included, gets all of them. One file applies them, with no other code (`middleware.js`; in Next.js 16 `proxy.js`, exporting `proxy`):

```js
import { createElahMiddleware } from "@elah/gate/next";
export const middleware = createElahMiddleware({ gateUrl: process.env.ELAH_GATE_URL, siteId: process.env.ELAH_SITE_ID,
                                                 points: { pay: "POST /checkout*", account: "POST /signup" } });
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
```

- **Blocked family:** a 403 on every page. An agent that names itself is stopped at its first request; one posing as a browser once ELAH's signed signals mark it. A search engine is let in when its address's reverse DNS proves it, and told to come back (503) when DNS can't be asked; its name alone lets nobody in. The list is signed by the gate, checked here and kept a minute; if the gate can't be reached the last list is used, and with none everyone gets in.
- **At a decision point** (`points`, as in the Cloudflare Worker's `ELAH_POINTS`): agents are held as your capability levels say, with a 403 asking a person to finish the step (or a redirect to `confirmUrl`). People are never held.
- **Already have middleware?** `const held = await elah(request); if (held) return held;`
- **One decision, in its route:** `const held = await guard(request, "pay", { gateUrl }); if (held) return held;`
- **Anywhere else** (Express, a Server Action): `await entrance(await accessList(GATE, SITE_ID), userAgent, signatureAgent, flow, clientIp)` names the family to answer 403 to; `hold(flow, "pay", { userAgent })` says why to stop a decision, or null.
- **With `ELAH_SECRET`** (a long random text, the same for the middleware and the route), an agent or an unclear visitor at a decision point is first sent through ELAH's screening and back to `/elah/return`, exactly as with the Worker. Without it nobody is sent anywhere. If ELAH is down, or no longer screens your site, `guard()` and the middleware send nobody there: people go on, agents ELAH knows of are held. If you act on `check()` yourself, ask `await canScreen(gateUrl, siteId)` before you redirect to the screening, and use `hold()` when it says no.

The middleware answers `/elah/healthz` itself, so the Controls page shows that the entrance rules are on and at which points. If you apply the rules in your own code, say so: `createElahRoute({ gateUrl, enforces: { entrance: true, points: ["pay"] } })`.

**Limits:** decision points are matched on method and path, so a Server Action is matched by the address of its page. An agent that runs none of your page carries no signed levels: the default level applies to it. Search engines are proven by the visitor's address: on Vercel that is automatic; elsewhere pass `clientIp: (request) => ...` with an address your own edge vouches for, never a header a visitor can set. Without it a search engine ELAH's evidence calls an agent is refused when "Other agents" is blocked.

## Signed agents and your own bot score

Agent platforms that sign their requests (Web Bot Auth, for example ChatGPT's agent) are recognised automatically: the route forwards the signature headers, and the gate checks them against the platform's published keys (`flow.identity`). If your site already has bot management, pass its result and ELAH counts it as evidence:

```js
createElahRoute({ gateUrl, botScore: (request) => ({ vendor: "vercel-botid", automated: true, verified: false }) });
```

## Screening page (optional step-up)

To send a visitor to ELAH's screening page:
1. Make a nonce with `newNonce()` and keep it in that visitor's session.
2. Redirect to `gateUrl(GATE_URL, SITE_ID, returnUrl, nonce, { prefix: "/elah" })`.
3. On return, call `verifyReport(GATE_URL, SITE_ID, token)` and admit only if `admitted(result, nonce)`.

## Settings

| Variable | Value |
|---|---|
| `ELAH_GATE_URL` | `https://gate.elahsecurity.com` |
| `ELAH_SITE_ID` | Your site id, given by ELAH when your site is registered |
| `ELAH_SECRET` | Optional, a long random text: adds the screening step at decision points |

## What ELAH collects

The script reads page addresses, link and form-field **names** (never what anyone types), input counts and timings, and how decision buttons are clicked. The proxy forwards only ELAH's own cookies (`elah_gate`, `elah_obs`), never yours.

## Tests

Run `npm test`. One test checks that tokens signed by the real ELAH gate (Python) verify here.
