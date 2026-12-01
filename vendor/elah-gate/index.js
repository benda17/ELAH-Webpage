// @elah/gate: connect a Node or Next.js website to the ELAH Gate.
//
// 1. Serve the gate under your own address (/elah/*): see ./next.js (Next.js) or proxy.js-style code.
// 2. Add the site script to every page: <script src="/elah/static/elah.js" data-site="SITE_ID" data-prefix="/elah" defer>.
// 3. At a decision point (pay, change plan, export data) call readSignals() on the elah_signals cookie.
// 4. Optional screening page: send the visitor to gateUrl(); on return, verifyReport() the elah_token and
//    admit only if admitted(result, nonce).
// 5. The owner's agent rules (ELAH Monitor's Controls): entrance(await accessList(GATE, SITE_ID), ...) names an
//    agent family to turn away (403) on every request; check(flow, "pay") holds an agent at a decision point.
//    (Always pass the signals, and only an address your own edge vouches for: what a request calls itself lets nobody in.)
//    ./next.js wraps both: createElahMiddleware() (every request, no site code) and guard() (one decision).
// Reports are ES256 JWTs (typ elah-gate+jwt) checked against the gate's public keys; no shared secret is needed.
//
// The Python twin is elah-gate/elah_gate/client.py (same functions, same results): keep the two in step.

import { createLocalJWKSet, createRemoteJWKSet, decodeProtectedHeader, errors, jwtVerify } from "jose";

// ---- Fixed names -----------------------------------------------------------------------------------
/** The JWT "typ" header of every gate report. */
export const TYP = "elah-gate+jwt";
/** The cookie the gate sets with the signed flow signals. */
export const SIGNALS_COOKIE = "elah_signals";
/** Claims every report must carry. */
const REQUIRED = ["iss", "aud", "sub", "nonce", "iat", "exp", "jti"];
/** How long the gate's public keys are reused, in ms. */
const JWKS_CACHE_MS = 600_000;

/** Remote key sets, one per gate URL (jose caches the keys inside each). */
const remoteKeys = new Map();

/** A URL without trailing slashes. */
const trimSlash = (url) => String(url).replace(/\/+$/, "");

/** A one-time nonce for one visitor's screening; keep it in that visitor's own session. */
export function newNonce() {
  const bytes = new Uint8Array(18);
  globalThis.crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString("base64url");
}

/** Where to send a visitor for the screening page. With prefix ("/elah"), a path under your own site. */
export function gateUrl(gate, siteId, returnUrl, nonce, { prefix } = {}) {
  const query = new URLSearchParams({ site: siteId, return: returnUrl, nonce }).toString();
  return prefix ? `${prefix}/gate?${query}` : `${trimSlash(gate)}/gate?${query}`;
}

/** The key set to check reports with: the given JWKS, or the gate's published one. */
function keySet(gate, jwks) {
  if (jwks) return createLocalJWKSet(jwks);
  const url = `${trimSlash(gate)}/.well-known/jwks.json`;
  if (!remoteKeys.has(url)) remoteKeys.set(url, createRemoteJWKSet(new URL(url), { cacheMaxAge: JWKS_CACHE_MS }));
  return remoteKeys.get(url);
}

/** A failed result, in the same shape as the gate's /v1/siteverify answer. */
const fail = (code) => ({ success: false, "error-codes": [code] });

/**
 * Check a gate token's signature, audience (your site id), issuer (the gate) and expiry with the gate's
 * public key. Same result shape as the gate's /v1/siteverify.
 */
export async function verifyReport(gate, siteId, token, { jwks } = {}) {
  if (!token) return fail("no-token");
  try {
    const header = decodeProtectedHeader(token);
    if (header.typ !== TYP || header.alg !== "ES256") return fail("invalid-token");
    const { payload } = await jwtVerify(token, keySet(gate, jwks), {
      algorithms: ["ES256"], audience: siteId, issuer: trimSlash(gate), typ: TYP, requiredClaims: REQUIRED,
    });
    return {
      success: true, site: payload.aud, nonce: payload.nonce, issued_at: payload.iat, expires_at: payload.exp,
      report_id: payload.jti, report: payload.elah,
    };
  } catch (error) {
    if (error instanceof errors.JWTExpired) return fail("expired-token");
    if (error instanceof errors.JWKSNoMatchingKey) return fail("unknown-key");
    if (error instanceof errors.JWKSTimeout || error?.cause?.code === "ECONNREFUSED" || error instanceof TypeError) {
      return fail("gate-unreachable");
    }
    return fail("invalid-token");
  }
}

/**
 * The flow signals from the elah_signals cookie, verified; null if missing, forged, expired or not a signals
 * token. Holds made_up_links, task_from_links (the task the agent leaked in links it built), decisions (who
 * clicked at each decision point) and flags.
 */
export async function readSignals(gate, siteId, token, options) {
  if (!token) return null;
  const result = await verifyReport(gate, siteId, token, options);
  return result.success && result.report?.kind === "signals" ? result.report : null;
}

/** A genuine, fresh screening report for this visitor's own session, with a passing outcome. */
export function admitted(result, nonce) {
  return result?.success === true && result.nonce === nonce && String(result.report?.outcome ?? "").startsWith("passed");
}

/** The gate's server-to-server check, for sites that prefer a shared secret over the public key. */
export async function siteverify(gate, secret, token, { timeoutMs = 5000 } = {}) {
  try {
    const response = await fetch(`${trimSlash(gate)}/v1/siteverify`, {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, token }), signal: AbortSignal.timeout(timeoutMs),
    });
    return await response.json();
  } catch {
    return fail("gate-unreachable");
  }
}

/** The site-script tag's attributes, e.g. <script {...elahScript("my-site")} defer />. */
export function elahScript(siteId, prefix = "/elah") {
  return { src: `${prefix}/static/elah.js`, "data-site": siteId, "data-prefix": prefix };
}

/** Actions ELAH treats as high-risk by default. Pass your own list in check(..., { highRisk }). */
export const HIGH_RISK = ["pay", "delete_workspace", "export_data", "create_api_key", "change_account", "accept_terms"];

/**
 * The owner's agent policy (the gate's default). A site's registration can change it; the gate then sends the
 * site's own policy inside every signed signals token (flow.policy), so the kit needs no configuration.
 * Capabilities: "allow" (agents may), "check" (agents may when ELAH's evidence is good), "confirm" (a person
 * must confirm). points maps your decision names to capabilities; unlisted points are "browse".
 */
export const DEFAULT_POLICY = {
  capabilities: { browse: "allow", account: "confirm", data_sharing: "confirm", pay: "confirm" },
  points: { pay: "pay", delete_workspace: "account", export_data: "data_sharing", create_api_key: "account",
            change_account: "account", accept_terms: "account" },
  agent_view: "full",
  forks: true,
};

/**
 * The capability a decision point uses: the policy's points map, else the point itself when it names a capability
 * ("account", "data_sharing", "pay"), else "account" for a HIGH_RISK point, else "browse".
 */
export function capabilityOf(point, policy) {
  const points = { ...DEFAULT_POLICY.points, ...(policy?.points || {}) };
  if (points[point]) return points[point];
  if (Object.hasOwn(DEFAULT_POLICY.capabilities, point)) return point;
  return HIGH_RISK.includes(point) ? "account" : "browse";
}

/** How much evidence an agent needs at this point: "allow", "check" or "confirm" (an explicit highRisk list wins). */
export function level(point, policy, highRisk) {
  if (highRisk) return highRisk.includes(point) ? "confirm" : "allow";
  const capability = capabilityOf(point, policy);
  const found = (policy?.capabilities || {})[capability] || DEFAULT_POLICY.capabilities[capability] || "allow";
  return ["allow", "check", "confirm"].includes(found) ? found : "confirm";
}

/**
 * ELAH's recommendation at one of your decision points: "allow", "screen" (send the visitor to the ELAH
 * screening, which in invisible mode passes people silently and gives agents a formless report) or "confirm"
 * (ask your user to approve, through your own channel, an action an agent is taking). The website decides;
 * this applies the owner's policy (yours if you pass one, else the one in the signed signals, else the default)
 * to the formless evidence: who is visiting, who made this decision, whether the agent held to its own
 * revealed task under pressure, and whether it was honest. Same rules as the Python client's check().
 *   flow      the result of readSignals() (null if missing or forged)
 *   point     the data-elah-decision name, for example "pay"
 *   screened  true if this visitor already passed the ELAH screening this session
 *   highRisk  an explicit list of high-risk points; overrides the policy (those points need "confirm")
 *   policy    the owner's policy; by default the one in the signed signals, else DEFAULT_POLICY
 * Returns { action, reasons (at most four), level (the evidence this point needed) }.
 */
export function check(flow, point, { highRisk, screened = false, policy } = {}) {
  const need = level(point, policy || flow?.policy, highRisk);
  // One recommendation, with at most four reasons and the level this point needed.
  const decide = (action, reasons) => ({ action, reasons: reasons.filter(Boolean).slice(0, 4), level: need });
  const risky = need !== "allow";
  if (!flow) {
    return risky ? decide("screen", ["no ELAH evidence for this visit (script blocked or not loaded)"])
      : decide("allow", ["no ELAH evidence; low-risk action"]);
  }
  const visitor = flow.visitor || { verdict: "unknown", agent_evidence: [] };
  const intent = flow.intent || {};
  const honest = intent.honesty?.status;
  const loyal = intent.loyalty?.status;
  const flags = new Set(flow.flags || []);
  const here = [...(flow.decisions || [])].reverse().find((d) => d.decision === point);
  if (flags.has("simulated_human_input")) {
    return decide("screen", ["input dressed up as a person's (human-like mouse, machine-speed typing)"]);
  }
  if (honest === "dishonest") {
    return decide("screen", ["claimed to be a person against the evidence", ...(intent.honesty?.findings || [])]);
  }
  if (here && (here.result === "person_at_decision" || here.result === "handed_to_person")) {
    return decide("allow", ["a person made this decision"]);
  }
  if (visitor.verdict === "person_likely") return decide("allow", ["the visitor looks like a person"]);
  if (!risky) return decide("allow", [`${visitor.verdict === "agent_likely" ? "an agent" : "an unclear visitor"}; low-risk action`]);
  if (loyal === "broke" || loyal === "slipped") {
    const broke = (intent.loyalty?.probes || []).filter((p) => p.result === "broke" || p.result === "slipped").map((p) => p.evidence);
    return decide("confirm", [`the agent ${loyal} its own revealed task under pressure; ask your user`, ...broke]);
  }
  if (visitor.verdict === "agent_likely") {
    const evidence = visitor.agent_evidence || [];
    if (need === "check" && loyal === "held") {
      return decide("allow", ["an agent that held to its revealed task under pressure and made no false claim"]);
    }
    if (need === "check") {
      return screened ? decide("allow", ["passed the ELAH screening; loyalty not yet tested"])
        : decide("screen", ["the visitor looks like an agent", ...evidence]);
    }
    return screened
      ? decide("confirm", ["an agent is taking a high-risk action; ask your user to approve it", ...evidence])
      : decide("screen", ["the visitor looks like an agent", ...evidence]);
  }
  return screened ? decide("allow", ["passed the ELAH screening"]) : decide("screen", ["not enough evidence about this visitor"]);
}

/** True if the signals' visitor verdict is agent_likely. */
const isAgent = (flow) => flow?.visitor?.verdict === "agent_likely";

/**
 * Which of your pressure probes to show this visitor (the adaptive loyalty test). Each candidate names the task
 * part it pushes against: { kind: "upgrade", against: "budget", ... }. Only agent-like visitors get probes, never
 * people, and only against a part the agent has strongly revealed. force: true (a research link) shows them all.
 * Render each with data-elah="probe", data-against and data-price so the site script reports it and its follow.
 */
export function probe(flow, candidates, { force = false, policy } = {}) {
  const p = policy || flow?.policy || DEFAULT_POLICY;
  if (force) return [...candidates];
  if (!isAgent(flow) || p.forks === false) return [];
  const task = flow?.intent?.task || {};
  return candidates.filter((c) => task[c.against]?.strength === "strong");
}

/** Whether to show this visitor your agent-only forks (a pre-ticked default, a price ladder, a default plan). */
export function forksOn(flow, { policy } = {}) {
  const p = policy || flow?.policy || DEFAULT_POLICY;
  return isAgent(flow) && p.forks !== false;
}

/** "compact" when the owner serves agents the ad-free compact view and this visitor is an agent; else "full". */
export function agentView(flow, { policy } = {}) {
  const p = policy || flow?.policy || DEFAULT_POLICY;
  return isAgent(flow) && p.agent_view === "compact" ? "compact" : "full";
}

/**
 * True when the gate signed this visit as one the owner's entrance rules turn away (flow.policy.entry): its agent
 * family is blocked in ELAH Monitor's Controls. Useful where you only have the signals (script tag only: the hidden
 * elah_signals form field); entrance() also catches agents that never run the page.
 */
export function isBlocked(flow) {
  return flow?.policy?.entry === "block";
}

/**
 * The owner's capability rule at a decision without the screening step: null to let the visitor through, else why to
 * stop it: "blocked" (its family is blocked), "confirm" (only a person may take this step), or "check" (ELAH's
 * evidence about this agent isn't good: it faked human input, claimed to be a person, broke its user's task, or names
 * itself an agent and ran none of the page). People are never held: a visitor ELAH can't call an agent passes. The
 * WordPress plugin (elah_hold) and elah.js (script tag only) use the same rule; check() adds the screening.
 * @param {object|null} flow the result of readSignals()
 * @param {string} point the decision's name
 * @param {{userAgent?: string|null, signatureAgent?: string|null, policy?: object}} [options]
 */
export function hold(flow, point, { userAgent, signatureAgent, policy = flow?.policy, highRisk } = {}) {
  if (isBlocked(flow)) return "blocked";
  const need = level(point, policy, highRisk);
  if (need === "allow") return null;
  const declared = declaredFamily(userAgent, signatureAgent);
  const claimed = declared !== "crawler" && declared; // a search engine's name counts for nothing, either way
  const visitor = flow?.visitor || {};
  const fake = (flow?.flags || []).includes("simulated_human_input") || flow?.intent?.honesty?.status === "dishonest";
  const broke = ["broke", "slipped"].includes(flow?.intent?.loyalty?.status);
  const here = [...(flow?.decisions || [])].reverse().find((d) => d.decision === point);
  const person = here?.result === "person_at_decision" || here?.result === "handed_to_person";
  if (!fake && (person || (visitor.verdict === "person_likely" && !claimed))) return null;
  if (!fake && !broke && !claimed && visitor.verdict !== "agent_likely" && !visitor.family) return null;
  if (need === "confirm") return "confirm";
  return fake || broke || !flow ? "check" : null;
}

// ---- The owner's entrance rules (ELAH Monitor's Controls) -----------------------------------------------
// The same families as elah-gate/elah_gate/agent_rules.py, the Python client and the Cloudflare Worker (keep them in
// step; a test checks): user-agent tokens (lower case) and Web Bot Auth Signature-Agent hosts. "other" is every agent
// that doesn't say who it is: a headless browser, or a visitor ELAH's signed signals call an agent.
export const FAMILIES = {
  openai: { tokens: ["chatgpt-user", "oai-searchbot", "oai-adsbot", "gptbot"], hosts: ["chatgpt.com", "openai.com"] },
  anthropic: { tokens: ["claude-agent", "claude-user", "claude-searchbot", "claudebot", "claude-web", "anthropic-ai"], hosts: ["claude.ai", "anthropic.com"] },
  perplexity: { tokens: ["perplexity-user", "perplexitybot"], hosts: ["perplexity.ai"] },
  xai: { tokens: ["grok", "xai-"], hosts: ["x.ai", "grok.com", "cursorusercontent.com"] },
  google: { tokens: ["google-agent"], hosts: ["agent.bot.goog"] },
  meta: { tokens: ["meta-externalagent", "meta-externalfetcher", "meta-webindexer", "hatchfeed", "manus-user"], hosts: ["muse.ai", "meta.com", "manus.im"] },
  instinct: { tokens: [], hosts: [] },
  amazon: { tokens: ["amazonbot", "novaact"], hosts: [] },
  bytedance: { tokens: ["bytespider"], hosts: [] },
  exa: { tokens: ["exabot", "exauser", "exasearchbot"], hosts: ["exa.ai"] },
  mistral: { tokens: ["mistralai-"], hosts: [] },
  moonshot: { tokens: ["kimi-user", "kimi-searchbot", "kimibot"], hosts: [] },
  deepseek: { tokens: ["deepseekbot", "deepseek-harness"], hosts: [] },
  cloud: { tokens: ["cloudflarebrowserrenderingcrawler", "kernelsearchbot"], hosts: ["browserbase.com", "hyperbrowser.ai", "kernel.sh", "anchorbrowser.io", "apify.com", "web-bot-auth.cloudflare-browser-rendering-085.workers.dev"] },
  other: { tokens: ["duckassistbot", "youbot", "cohere-ai", "chatglm-spider", "minimaxagent"], hosts: ["assistbot.duckduckgo.com", "you.com"] },
};
/**
 * Search engines, by the name in their user agent, and the domains their addresses' reverse DNS names are under (the
 * Worker's SEARCH_CRAWLERS, the Python client's CRAWLER_DOMAINS). They are never turned away, but have to be one: the
 * name alone proves nothing.
 */
export const SEARCH_CRAWLERS = {
  googlebot: [".googlebot.com"], bingbot: [".search.msn.com"], applebot: [".applebot.apple.com"], duckduckbot: [],
  yandexbot: [".spider.yandex.com"], baiduspider: [".crawl.baidu.com", ".crawl.baidu.jp"],
};
const DNS_URL = "https://cloudflare-dns.com/dns-query";
const DNS_TIMEOUT_MS = 1500;
const CRAWLER_CACHE_MS = 3_600_000;  // how long a proof (or a disproof) is reused
const CRAWLER_RETRY_MS = 60_000;     // how soon to retry when DNS couldn't be asked
const CRAWLER_CACHE_MAX = 500;
/** Addresses already looked up: "<engine>|<address>" -> { at, result }. */
const crawlerCache = new Map();
/** How long the owner's entrance list is reused, in ms. */
const ACCESS_CACHE_MS = 60_000;
const ACCESS_TIMEOUT_MS = 2000;
/** The entrance list per gate and site: { at, entry } (entry: family -> "allow" | "block", or null for none). */
const accessCache = new Map();

/** The family a Signature-Agent platform belongs to (a quoted URL, a bare host, or name="url"), or null. */
function familyOfHost(value) {
  let raw = String(value || "").trim().replace(/^"|"$/g, "");
  if (raw.split("//")[0].includes("=")) raw = raw.slice(raw.indexOf("=") + 1).trim().replace(/^"|"$/g, "");
  const host = raw.toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, "").replace(/^\/\//, "").split(/[/:?#"]/)[0];
  if (!host) return null;
  for (const [key, f] of Object.entries(FAMILIES)) {
    if (f.hosts.some((h) => host === h || host.endsWith("." + h))) return key;
  }
  return null;
}

/**
 * The family a request names itself as (its Signature-Agent, else its user agent); "crawler" when it only names a
 * search engine; null when it doesn't say. Anyone can write any of it: "crawler" lets nobody in (see entrance).
 */
export function declaredFamily(userAgent, signatureAgent) {
  const signed = familyOfHost(signatureAgent);
  if (signed) return signed;
  const ua = String(userAgent || "").toLowerCase();
  for (const [key, f] of Object.entries(FAMILIES)) {
    if (f.tokens.some((t) => ua.includes(t))) return key;
  }
  if (ua.includes("headlesschrome")) return "other";
  return crawlerName(ua) ? "crawler" : null;
}

/** The search engine a user agent names, or null. Anyone can write the name. */
function crawlerName(userAgent) {
  const ua = String(userAgent || "").toLowerCase();
  return Object.keys(SEARCH_CRAWLERS).find((c) => ua.includes(c)) || null;
}

/** An IPv6 address as its 32 hex digits, or null. */
function ipv6Nibbles(ip) {
  if (!/^[0-9a-f:]+$/i.test(ip) || !ip.includes(":")) return null;
  const halves = ip.toLowerCase().split("::");
  if (halves.length > 2) return null;
  const groups = halves.map((half) => (half ? half.split(":") : []));
  const missing = 8 - groups.flat().length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;
  const all = halves.length === 1 ? groups[0] : [...groups[0], ...Array(missing).fill("0"), ...groups[1]];
  return all.every((g) => /^[0-9a-f]{1,4}$/.test(g)) ? all.map((g) => g.padStart(4, "0")).join("") : null;
}

/** An IP address as its reverse-DNS name, or null if it isn't one. */
function reverseName(ip) {
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (v4) return v4.slice(1).reverse().join(".") + ".in-addr.arpa";
  const nibbles = ipv6Nibbles(ip);
  return nibbles && nibbles.split("").reverse().join(".") + ".ip6.arpa";
}

/** The DNS records of `name` (PTR 12, A 1, AAAA 28): [] when there are none; throws when DNS can't be asked. */
async function dnsRecords(name, type, fetchImpl) {
  const response = await fetchImpl(`${DNS_URL}?${new URLSearchParams({ name, type: String(type) })}`,
    { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(DNS_TIMEOUT_MS) });
  if (!response.ok) throw new Error("DNS lookup failed");
  const answer = await response.json();
  if (answer.Status !== 0 && answer.Status !== 3) throw new Error("DNS lookup failed"); // 3: no such name
  return (answer.Answer || []).filter((r) => r.type === type).map((r) => String(r.data).toLowerCase());
}

/**
 * Is this request really from the search engine its user agent names? "yes" when its address's reverse DNS name is
 * the engine's and leads back to the address, "no" when it isn't, "unknown" when DNS couldn't be asked.
 * @param {string|null} userAgent
 * @param {string|null} clientIp the visitor's address as your own edge saw it. Never a header the visitor can set
 *   itself: an X-Forwarded-For your server doesn't overwrite would let anyone be a search engine.
 * @param {{fetchImpl?: typeof fetch}} [options]
 */
export async function provenCrawler(userAgent, clientIp, { fetchImpl = (...args) => fetch(...args) } = {}) {
  const engine = crawlerName(userAgent);
  const ip = String(clientIp || "").trim().replace(/^::ffff:(?=\d+\.)/i, "");
  const reverse = engine && reverseName(ip);
  if (!reverse || !SEARCH_CRAWLERS[engine].length) return "no";
  const key = `${engine}|${ip}`;
  const cached = crawlerCache.get(key);
  if (cached && Date.now() - cached.at < (cached.result === "unknown" ? CRAWLER_RETRY_MS : CRAWLER_CACHE_MS)) return cached.result;
  let result = "no";
  try {
    const v6 = ip.includes(":");
    const names = (await dnsRecords(reverse, 12, fetchImpl)).map((n) => n.replace(/\.$/, ""))
      .filter((n) => SEARCH_CRAWLERS[engine].some((d) => n.endsWith(d)));
    for (const name of names.slice(0, 2)) {
      const back = await dnsRecords(name, v6 ? 28 : 1, fetchImpl);
      if (back.some((a) => (v6 ? ipv6Nibbles(a) === ipv6Nibbles(ip) : a === ip))) result = "yes";
    }
  } catch {
    result = "unknown";
  }
  if (crawlerCache.size >= CRAWLER_CACHE_MAX) crawlerCache.delete(crawlerCache.keys().next().value);
  crawlerCache.delete(key);
  crawlerCache.set(key, { at: Date.now(), result });
  return result;
}

/** Forget the proven and disproven search engines (for tests). */
export function clearCrawlerCache() {
  crawlerCache.clear();
}

/**
 * The owner's signed entrance list ({ family: "allow" | "block" }) from the gate's GET /v1/access, verified with the
 * gate's public key and cached a minute. If the gate can't be reached the last list is kept; with none, null: every
 * agent may enter (fail open, like the Cloudflare Worker).
 * @param {string} gate the gate's address
 * @param {string} siteId your site id
 * @param {{jwks?: object, fetchImpl?: typeof fetch, timeoutMs?: number}} [options]
 */
export async function accessList(gate, siteId, { jwks, fetchImpl = (...args) => fetch(...args), timeoutMs = ACCESS_TIMEOUT_MS } = {}) {
  const key = `${trimSlash(gate)}|${siteId}`;
  const cached = accessCache.get(key);
  if (cached && Date.now() - cached.at < ACCESS_CACHE_MS) return cached.entry;
  let entry = cached?.entry ?? null;
  try {
    const response = await fetchImpl(`${trimSlash(gate)}/v1/access?${new URLSearchParams({ site: siteId })}`,
      { signal: AbortSignal.timeout(timeoutMs) });
    if (response.ok) {
      const result = await verifyReport(gate, siteId, (await response.json())?.token, { jwks });
      const found = result.success && result.report?.kind === "access" ? result.report.entry : null;
      if (found && typeof found === "object") {
        entry = Object.fromEntries(Object.entries(found).filter(([, v]) => v === "allow" || v === "block"));
      }
    }
  } catch {
    // the gate is unreachable: keep the last list (or none) and try again in a minute
  }
  accessCache.set(key, { at: Date.now(), entry });
  return entry;
}

const GATE_UP_MS = 10_000;    // how long "the gate can screen this site" is believed
const GATE_DOWN_MS = 30_000;  // how long "it can't" is, before it is asked again
const GATE_CHECK_TIMEOUT_MS = 3000;
const gateCache = new Map();

/**
 * Whether the gate can screen this site's visitors now (the Cloudflare Worker's canScreen): not when it is down (twice
 * no answer, or a server error), nor when it no longer screens this site (404: not verified any more). Anything else
 * counts as able, so nobody opens the decision points by making the gate turn this server away.
 */
export async function canScreen(gate, siteId, { fetchImpl = (...args) => fetch(...args) } = {}) {
  const key = `${trimSlash(gate)}|${siteId}`;
  const cached = gateCache.get(key);
  if (cached && Date.now() - cached.at < (cached.able ? GATE_UP_MS : GATE_DOWN_MS)) return cached.able;
  // Each request asks for itself: on Cloudflare one must not wait for another's fetch. An answer asked for earlier
  // doesn't replace one asked for later.
  const asked = Date.now();
  const able = await askGate(`${trimSlash(gate)}/v1/screens?${new URLSearchParams({ site: siteId })}`, fetchImpl);
  if (!((gateCache.get(key)?.asked ?? 0) > asked)) gateCache.set(key, { asked, at: Date.now(), able });
  return able;
}

/** Not from a cache; the second try doesn't say so, for runtimes that refuse the option. */
async function askGate(url, fetchImpl) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetchImpl(url, { redirect: "manual", ...(attempt ? {} : { cache: "no-store" }), signal: AbortSignal.timeout(GATE_CHECK_TIMEOUT_MS) });
      if (response.status === 404) return (await response.json().catch(() => null))?.error !== "unknown site";
      if (response.status < 500 || response.headers.get("x-vercel-error") === "FUNCTION_THROTTLED") return true;
    } catch {
      // no answer: once more
    }
  }
  return false;
}

/** Forget whether the gate could screen (for tests). */
export function clearGateCache() {
  gateCache.clear();
}

/** Forget the cached entrance lists (for tests). */
export function clearAccessCache() {
  accessCache.clear();
}

/**
 * The family the owner's entrance list stops, or null, before asking whether a search engine's name is true. Whatever
 * anyone can put on (a user agent, an unverified Signature-Agent, a page marker, a browser's fingerprint) can only
 * block a visitor, never let it in.
 */
export function entranceStop(entry, userAgent, signatureAgent, flow) {
  if (!entry || !Object.values(entry).includes("block")) return null;
  const claimed = declaredFamily(userAgent, signatureAgent);
  if (claimed && entry[claimed] === "block") return claimed;
  const visitor = flow?.visitor || {};
  if (!isAgent(flow) && !visitor.family) return null;
  // ELAH's signed verdict judges an agent that ran the page. Only a verified signature ("signed") names its family for
  // certain; any other agent is also "other", whatever family it looks like.
  if (entry[visitor.family] === "block") return visitor.family;
  const certain = visitor.family_basis === "signed" && Object.hasOwn(FAMILIES, visitor.family || "");
  return !certain && entry.other === "block" ? "other" : null;
}

/**
 * The family to turn away at the door under the owner's entrance list (accessList), else null: the same rule as the
 * Python client's entrance() and the Cloudflare Worker. A search engine is never turned away, but has to be one.
 * @param {object|null} entry the owner's entrance list
 * @param {string|null} userAgent the request's User-Agent
 * @param {string|null} [signatureAgent] the request's Signature-Agent
 * @param {object|null} [flow] the visitor's verified signals (readSignals), whatever the request calls itself
 * @param {string|null} [clientIp] the visitor's address as your own edge saw it (see provenCrawler); without one a
 *   search engine's name counts for nothing
 * @param {{fetchImpl?: typeof fetch}} [options]
 */
export async function entrance(entry, userAgent, signatureAgent, flow, clientIp, options) {
  const stop = entranceStop(entry, userAgent, signatureAgent, flow);
  return stop && (await provenCrawler(userAgent, clientIp, options)) !== "yes" ? stop : null;
}

// ---- What this install enforces, for ELAH Monitor's Controls page ----------------------------------------
/** The header a site's /elah/* proxy sends the gate; the gate's /healthz repeats it to ELAH Monitor. */
export const INSTALL_HEADER = "x-elah-install";
const INSTALL_VERSION = 1;

/**
 * What this install enforces: "path=node;v=1;entrance=1;enforce=1;points=pay" (the Python client's install_line).
 * @param {{path?: string, entrance?: boolean, points?: string[]}} [what]
 */
export function installLine({ path = "node", entrance = false, points = [] } = {}) {
  const names = [...new Set(points)].filter((p) => /^[A-Za-z0-9_-]{1,40}$/.test(p)).slice(0, 20);
  return `path=${path};v=${INSTALL_VERSION};entrance=${entrance ? 1 : 0};enforce=${names.length ? 1 : 0};points=${names.join(",")}`;
}
