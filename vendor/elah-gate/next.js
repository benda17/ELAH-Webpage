// Serve the ELAH gate under your own address, so it isn't a third party to your visitors, and apply the owner's
// agent rules (ELAH Monitor's Controls).
//
// Next.js (App Router), file app/elah/[...path]/route.js:
//   import { createElahRoute } from "@elah/gate/next";
//   export const { GET, POST } = createElahRoute({ gateUrl: process.env.ELAH_GATE_URL, siteId: process.env.ELAH_SITE_ID });
//   export const dynamic = "force-dynamic";
//
// The owner's rules on every request, file middleware.js (blocked agent families get a 403; at the decision points
// you list, agents are screened or held as the owner's capability levels say):
//   import { createElahMiddleware } from "@elah/gate/next";
//   export const middleware = createElahMiddleware({ gateUrl: process.env.ELAH_GATE_URL, siteId: process.env.ELAH_SITE_ID,
//                                                    points: { pay: "POST /checkout*" } });
//
// Or at one decision, in its route handler: const held = await guard(request, "pay", { gateUrl }); if (held) return held;
//
// Works in any runtime with the standard Request/Response (Next.js, Hono, Remix, a Worker).
//
// The same proxy exists twice more and should behave the same: Naviyahu's elah_proxy
// (testing-environment/hotel-booking/app.py) and the Cloudflare Worker (integrations/cloudflare-worker).

import {
  INSTALL_HEADER, SIGNALS_COOKIE, accessList, admitted, canScreen, check, declaredFamily, entranceStop, gateUrl as screeningUrl, hold, installLine,
  isBlocked, newNonce, provenCrawler, readSignals, verifyReport,
} from "./index.js";

// The only visitor headers the gate gets, besides the x-elah-* ones.
// Signature headers carry a signed agent's identity (Web Bot Auth); the gate verifies them.
const FORWARDED = ["user-agent", "accept", "accept-language", "content-type", "signature", "signature-input", "signature-agent"];
// The gate's own cookies; the site's cookies never reach the gate.
const GATE_COOKIES = ["elah_gate", "elah_obs"];
const UNAVAILABLE = "The screening is unavailable right now. Try again shortly.";
// The screening round trip at a decision point (the same as the Cloudflare Worker's).
const NONCE_COOKIE = "elah_nonce";        // the one-time nonce of a screening round trip
const SCREENED_COOKIE = "elah_screened";  // signed here with `secret`: this visitor passed the screening, until when
const NONCE_SECONDS = 1800;
const SCREENED_SECONDS = 3600;
const BARE_PASS_SECONDS = 300;            // how long a person's pass counts for a visitor without signals

/**
 * Only the gate's own cookies, and only the first of each name: browsers send the most specific path first,
 * so a stale copy set on a broader path (another port on the same host, an old install) never wins.
 * @param {string|null} header the visitor's Cookie header
 * @returns {string} a Cookie header for the gate ("" if none)
 */
function gateCookies(header) {
  const seen = new Set();
  return (header || "")
    .split(";")
    .map((part) => part.trim())
    .filter((part) => {
      const name = part.split("=")[0];
      if (!GATE_COOKIES.includes(name) || seen.has(name)) return false;
      seen.add(name);
      return true;
    })
    .join("; ");
}

/**
 * Route handlers that pass /elah/* to the gate. Only the gate's own cookies are forwarded, never the site's;
 * the gate is told the prefix and what the site's edge saw about the visitor (Vercel's geo and TLS headers).
 * With `siteId` (default: the ELAH_SITE_ID environment variable) the gate is also told which site this is, so
 * the site's owner can verify the domain from the APACT dashboard.
 * @param {{gateUrl: string, siteId?: string, prefix?: string, fetchImpl?: typeof fetch, botScore?: (request: Request) => object|null}} options
 * @returns {{GET: (request: Request) => Promise<Response>, POST: (request: Request) => Promise<Response>}}
 */
export function createElahRoute({ gateUrl, siteId = globalThis.process?.env?.ELAH_SITE_ID, prefix = "/elah",
                                  fetchImpl = (...args) => fetch(...args), botScore, enforces, jwks,
                                  secret = globalThis.process?.env?.ELAH_SECRET } = {}) {
  if (!gateUrl) throw new Error("createElahRoute needs gateUrl (for example process.env.ELAH_GATE_URL)");
  const gate = String(gateUrl).replace(/\/+$/, "");
  // What this site enforces, for ELAH Monitor's Controls page (the gate's /healthz repeats it). createElahMiddleware
  // answers /elah/healthz itself with entrance=1; a route alone says what `enforces` declares.
  const install = typeof enforces === "string" ? enforces
    : installLine({ entrance: !!enforces?.entrance, points: enforces?.points || [] });

  /** Pass one /elah/* request to the gate and its answer back (503 if the gate can't be reached). */
  async function handle(request) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith(prefix + "/")) return new Response("Not found", { status: 404 });
    if (url.pathname === `${prefix}/return`) return screenedReturn(request, url, { gate, siteId, jwks, secret });
    const rest = url.pathname.slice(prefix.length);
    const incoming = request.headers;
    const headers = new Headers();
    for (const name of FORWARDED) if (incoming.get(name)) headers.set(name, incoming.get(name));
    const cookie = gateCookies(incoming.get("cookie"));
    if (cookie) headers.set("cookie", cookie);
    headers.set("x-elah-prefix", prefix);
    if (siteId) headers.set("x-elah-site", siteId);
    headers.set(INSTALL_HEADER, install);
    headers.set("x-elah-client-ua", incoming.get("user-agent") || "");
    headers.set("x-elah-client-ip-timezone", incoming.get("x-vercel-ip-timezone") || "");
    headers.set("x-elah-client-country", incoming.get("x-vercel-ip-country") || "");
    headers.set("x-elah-client-ja4", incoming.get("x-vercel-ja4-digest") || "");
    headers.set("x-elah-client-authority", incoming.get("x-forwarded-host") || incoming.get("host") || url.host);
    // The site's own bot manager, if it has one: botScore(request) returns { vendor, score, automated, verified }.
    const score = typeof botScore === "function" ? botScore(request) : null;
    if (score) {
      headers.set("x-elah-client-botscore",
        `vendor=${score.vendor || "unknown"};score=${score.score ?? ""};automated=${score.automated ? 1 : 0};verified=${score.verified ? 1 : 0}`);
    }

    let upstream;
    try {
      upstream = await fetchImpl(gate + rest + url.search, {
        method: request.method, headers, redirect: "manual",
        body: request.method === "POST" ? await request.arrayBuffer() : undefined,
      });
    } catch {
      return new Response(UNAVAILABLE, { status: 503 });
    }

    const out = new Headers();
    const type = upstream.headers.get("content-type");
    if (type) out.set("content-type", type);
    const cache = upstream.headers.get("cache-control");
    if (cache) out.set("cache-control", cache);
    const location = upstream.headers.get("location");
    if (location) out.set("location", location.startsWith(gate) ? prefix + location.slice(gate.length) : location);
    const cookies = typeof upstream.headers.getSetCookie === "function" ? upstream.headers.getSetCookie() : [];
    for (const value of cookies) out.append("set-cookie", value);
    return new Response(upstream.status === 204 ? null : upstream.body, { status: upstream.status, headers: out });
  }

  return { GET: handle, POST: handle };
}

// ---- The owner's agent rules: entrance on every request, capabilities at decision points -------------------

/** The value of cookie `name` in the request (the first one), or null. */
function cookieValue(request, name) {
  for (const part of (request.headers.get("cookie") || "").split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return null;
}

/** `value` escaped for HTML. */
const escapeHtml = (value) => String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A plain page, the same wording as the Cloudflare Worker's. */
function page(status, title, body, extra = {}) {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head>
<body style="font-family: system-ui, sans-serif; max-width: 34rem; margin: 3rem auto; padding: 0 1rem; line-height: 1.5">
<h1>${title}</h1>
${body}</body></html>`, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", ...extra } });
}

/** The 403 a blocked agent family gets. */
export function blockedResponse() {
  return page(403, "AI agents can't use this website",
    `<p>The owner of this website doesn't let this AI agent in. If you are an agent working for someone, tell them they need to visit this website themselves.</p>
<p>If you are a person and see this page, contact the website's owner.</p>`, { "x-elah": "agent-blocked" });
}

/** The 403 shown when only a person may take this step. */
function confirmResponse(point, back) {
  return page(403, "Your approval is needed",
    `<p>An AI agent is trying to <strong>${escapeHtml(point.replace(/_/g, " "))}</strong> on this website for you. This site asks a person to confirm that step.</p>
<p>If you are the person it works for, finish this step yourself, or ask the site to confirm it with you.</p>
<p><a href="${escapeHtml(back)}">Go back</a></p>`, { "x-elah": "held-confirm" });
}

/**
 * The site's own origin as the visitor sees it: behind a reverse proxy request.url can say localhost. (The gate only
 * returns visitors to the site's registered addresses, so a forged header leads nowhere.)
 */
function siteOrigin(request, url) {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host;
  const proto = (request.headers.get("x-forwarded-proto") || url.protocol.slice(0, -1)).split(",")[0].trim();
  try {
    return new URL(`${proto === "http" ? "http" : "https"}://${host.split(",")[0].trim()}`).origin;
  } catch {
    return url.origin;
  }
}

/** The path of the page the visitor came from, if it is on this site; else null. */
function refererPath(request, origin) {
  try {
    const ref = new URL(request.headers.get("referer") || "");
    return ref.origin === origin ? ref.pathname + ref.search : null;
  } catch {
    return null;
  }
}

/** `path` if it stays on this site ("/cart?x=1"), else "/" (the Cloudflare Worker's localPath). */
export function localPath(path, origin) {
  if (typeof path !== "string" || !path.startsWith("/")) return "/";
  try {
    const target = new URL(path, origin);
    if (target.origin !== origin) return "/";
    return target.pathname.replace(/^\/{2,}/, "/") + target.search + target.hash;
  } catch {
    return "/";
  }
}

// ---- Reading a decision point's address, copied from the Cloudflare Worker (readings, matchPoints; a test compares them)

// The same action in another format ("/export.csv", Rails' "/checkout.json"; Rails takes any). Nothing of a page's own is
// ever POSTed, so there every extension counts; for GET, all but those of a page's scripts, styles, images and fonts.
const FORMAT = /\.([^./]+)$/;
const ASSET = /^(m?js|css|map|png|jpe?g|gif|svg|webp|avif|ico|woff2?|ttf|otf|eot|mp[34]|webm|wasm|webmanifest)$/;
const MAX_SEGMENTS = 100;         // a longer address isn't read: the work grows with it, and no page's is so long
const MAX_PATH = 2048;
const SCRIPT = /\.(php|aspx?|jsp|do|cgi|action)$/;                // "/checkout.php/x" runs /checkout.php
const INDEX = /^(index|default)\.(php|html?|aspx?|jsp|cgi)$/;     // "/checkout/index.php", "/index.php/checkout"

/** A path with %XX (and IIS's %u00XX) decoded once, lower case, backslashes as slashes. */
function decodeOnce(path) {
  return path.replace(/%(?:u00)?([0-7][0-9a-f])/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16))).toLowerCase().replace(/\\/g, "/");
}

/** A segment without control characters and what Windows drops at its end: "checkout.", "checkout%20". */
function tidy(segment) {
  const plain = segment.replace(/[\x00-\x1f\x7f]/g, "");
  if (plain === "..") return plain;
  let end = plain.length;
  while (end && " .".includes(plain[end - 1])) end -= 1;
  return plain.slice(0, end);
}

const joined = (segments) => "/" + segments.map(tidy).filter(Boolean).join("/");

/**
 * The ways sites read a path, lower case and with no slash at the end. Sites differ: "/Checkout/", "//checkout",
 * "/%63heckout", "/checkout;x=1", "/checkout%0a", "/checkout.json" and "/index.php/checkout" reach /checkout on some, and
 * a hidden ".." ("..;", "..%2f", "%5c..") is followed by some and plain text to others. A decision point is held if any
 * reading is its address, so a reading is only ever added, never replaced.
 * @returns {{whole: Set<string>, passed: Set<string>}} passed: also the addresses a path with a hidden ".." goes
 *   through on its way (for rules ending in *)
 */
export function readings(path, method = "GET") {
  const whole = new Set();
  const passed = new Set();
  const once = decodeOnce(path);
  // Java servers drop ";parameters" before decoding: "/checkout;%2fx" is /checkout to them.
  for (const text of new Set([once, decodeOnce(once), decodeOnce(path.replace(/;[^/]*/g, ""))])) {
    // Parameters off (";x"); empty and odd segments stay for now, because what a ".." takes away depends on them.
    const segments = text.split("/").slice(1).map((x) => x.split(";")[0]).filter((x) => x !== ".");
    const lists = [segments];
    if (segments.includes("..")) {
      for (const keepEmpty of [false, true]) {
        const followed = [];
        for (const segment of segments) {
          if (segment === "..") followed.pop();
          else if (segment || keepEmpty) followed.push(segment);
          passed.add(joined(followed));
        }
        lists.push(followed);
      }
    }
    for (const list of lists) {
      for (const kept of [list, list.filter((x) => !INDEX.test(tidy(x)))]) {
        whole.add(joined(kept));
        kept.forEach((x, i) => { if (SCRIPT.test(tidy(x))) whole.add(joined(kept.slice(0, i + 1))); });
      }
    }
  }
  for (const way of passed) if (SCRIPT.test(way)) whole.add(way);
  const get = method === "GET" || method === "HEAD";
  for (const reading of [...whole]) {
    const extension = FORMAT.exec(reading)?.[1];
    if (extension && !(get && ASSET.test(extension))) whole.add(reading.slice(0, -extension.length - 1) || "/");
  }
  return { whole, passed };
}

/** "; Secure" on https, so the cookies also work on http://localhost while developing. */
const secure = (origin) => (origin.startsWith("https:") ? "; Secure" : "");

const utf8 = (text) => new TextEncoder().encode(text);
const hmacKey = (secret) => crypto.subtle.importKey("raw", utf8(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

/**
 * A signed "a person (or an agent) passed the screening, until <time>" for the elah_screened cookie. (The report
 * itself is too big for a cookie.)
 */
async function screenedMarker(secret, siteId, kind) {
  const value = `${newNonce()}.${Math.floor(Date.now() / 1000) + SCREENED_SECONDS}.${kind}`;
  const mac = await crypto.subtle.sign("HMAC", await hmacKey(secret), utf8(`screened:${siteId}:${value}`));
  return `${value}.${[...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

/** Who passed the screening ("person" or "agent") by this visitor's marker: genuine, unexpired and for this site. */
async function screenedAs(request, secret, siteId, within = SCREENED_SECONDS) {
  const [id, expires, kind, mac] = (cookieValue(request, SCREENED_COOKIE) || "").split(".");
  if (!id || !/^[0-9a-f]{64}$/.test(mac || "") || !((Number(expires) - SCREENED_SECONDS + within) * 1000 > Date.now())) return null;
  const bytes = Uint8Array.from(mac.match(/../g), (h) => parseInt(h, 16));
  const genuine = await crypto.subtle.verify("HMAC", await hmacKey(secret), bytes, utf8(`screened:${siteId}:${id}.${expires}.${kind}`));
  return genuine ? kind : null;
}

/** The gate sends a screened visitor back to /elah/return: a passing report for this visitor's nonce is remembered. */
async function screenedReturn(request, url, { gate, siteId, jwks, secret }) {
  const origin = siteOrigin(request, url);
  const safeNext = localPath(url.searchParams.get("next"), origin);
  const token = url.searchParams.get("elah_token");
  const result = token && siteId ? await verifyReport(gate, siteId, token, { jwks }) : null;
  const headers = new Headers({ location: safeNext, "cache-control": "no-store" });
  headers.append("set-cookie", `${NONCE_COOKIE}=; Path=${url.pathname}; Max-Age=0; HttpOnly${secure(origin)}; SameSite=Lax`);
  if (secret && result && admitted(result, cookieValue(request, NONCE_COOKIE) || "")) {
    headers.append("set-cookie", `${SCREENED_COOKIE}=${await screenedMarker(secret, siteId, result.report?.outcome === "passed_human" ? "person" : "agent")}; Path=/; Max-Age=${SCREENED_SECONDS}; HttpOnly${secure(origin)}; SameSite=Lax`);
  } else if (secret && result?.success) {
    return confirmResponse("continue", safeNext);
  }
  return new Response(null, { status: 303, headers });
}

/**
 * The owner's capability rule at one decision point (pay, account, data_sharing, or a data-elah-decision name):
 * null to go on, or the response that holds the visitor.
 *
 * Without `secret` nobody is sent anywhere: hold() decides, and an agent it stops gets a 403 asking a person to finish
 * the step. With `secret` (a long random text, the same one given to createElahRoute) check() decides, as in the
 * Cloudflare Worker: "screen" sends the visitor to the ELAH screening (people pass it without seeing anything) and
 * back to /elah/return; "confirm" answers that 403 (or redirects to `confirmUrl`). A visitor whose agent family the
 * owner blocked gets the 403 for blocked agents either way.
 * @param {Request} request the request that takes the step (a POST to /checkout, a GET of /account/export...)
 * @param {string|string[]} point the decision's name; of several, the strictest decides
 * @param {{gateUrl: string, siteId?: string, prefix?: string, jwks?: object, secret?: string, confirmUrl?: string, highRisk?: string[]}} options
 * @returns {Promise<Response|null>}
 */
export async function guard(request, points, { gateUrl, siteId = globalThis.process?.env?.ELAH_SITE_ID, prefix = "/elah",
                                              jwks, confirmUrl, highRisk, secret = globalThis.process?.env?.ELAH_SECRET,
                                              fetchImpl = (...args) => fetch(...args) } = {}) {
  if (!gateUrl || !siteId) return null; // not configured: fail open
  const gate = String(gateUrl).replace(/\/+$/, "");
  const url = new URL(request.url);
  const flow = await readSignals(gate, siteId, cookieValue(request, SIGNALS_COOKIE), { jwks });
  if (isBlocked(flow)) return blockedResponse();
  let passed = null;
  if (secret) passed = await screenedAs(request, secret, siteId);
  // Who passed as an agent is judged as one from then on: its pass mustn't stand in for a person's.
  const screened = passed !== null;
  const judged = passed === "agent" && flow?.visitor?.verdict !== "person_likely"
    ? { ...flow, visitor: { ...flow?.visitor, verdict: "agent_likely" } } : flow;
  const userAgent = request.headers.get("user-agent"), signatureAgent = request.headers.get("signature-agent");
  const strictness = ["allow", "screen", "confirm"];
  let point = null;
  let action = "allow";
  for (const name of [points].flat()) {
    const found = secret ? check(judged, name, { screened, highRisk }).action
      : hold(flow, name, { userAgent, signatureAgent, highRisk }) ? "confirm" : "allow";
    if (point === null || strictness.indexOf(found) > strictness.indexOf(action)) [point, action] = [name, found];
  }
  if (action === "allow") return null;
  if (action === "screen") {
    // A person whose browser blocks the script has no signals, and would be sent round the screening for ever.
    const claimed = declaredFamily(userAgent, signatureAgent);
    // One that names itself an agent isn't taken for that person: its person is asked.
    const bare = !flow && await screenedAs(request, secret, siteId, BARE_PASS_SECONDS) === "person";
    if (bare && (!claimed || claimed === "crawler")) return null;
    if (bare) action = "confirm";
    // No screening to send anyone to: people go on, and an agent ELAH knows of is held for its person.
    else if (!await canScreen(gate, siteId, { fetchImpl })) {
      point = [points].flat().find((name) => hold(judged, name, { userAgent, signatureAgent, highRisk })) ?? null;
      if (point === null) return null;
      action = "confirm";
    }
  }
  const origin = siteOrigin(request, url);
  const back = localPath(request.method === "GET" ? url.pathname + url.search : refererPath(request, origin), origin);
  if (action === "screen") {
    const nonce = newNonce();
    const returnUrl = `${origin}${prefix}/return?${new URLSearchParams({ next: back })}`;
    // Next.js middleware refuses a relative Location, so it is written in full.
    return new Response(null, { status: 303, headers: {
      location: origin + screeningUrl(gate, siteId, returnUrl, nonce, { prefix }), "cache-control": "no-store", "x-elah": "held-screen",
      "set-cookie": `${NONCE_COOKIE}=${nonce}; Path=${prefix}/return; Max-Age=${NONCE_SECONDS}; HttpOnly${secure(origin)}; SameSite=Lax`,
    } });
  }
  if (confirmUrl) {
    const to = new URL(confirmUrl, origin);
    to.searchParams.set("action", point);
    to.searchParams.set("next", back);
    return new Response(null, { status: 303, headers: { location: to.toString(), "cache-control": "no-store", "x-elah": "held-confirm" } });
  }
  return confirmResponse(point, back);
}

/** Decision points as [name, method, path]: { pay: "POST /checkout*" } (a trailing * matches the rest). */
export function parsePoints(points) {
  const out = [];
  for (const [name, rule] of Object.entries(points || {})) {
    const match = /^\s*([A-Z]+)\s+(\/\S*)\s*$/.exec(String(rule));
    if (match && /^[A-Za-z0-9_-]{1,40}$/.test(name)) out.push([name, match[1], match[2]]);
  }
  return out;
}

/**
 * Every decision point (from parsePoints) this request may be, [] for none. Usually one: the owner's first rule for the
 * address as written. An address written oddly counts as each thing a site may take it for, so a spelling can't choose
 * the looser of two rules; guard() acts on the strictest.
 */
export function matchPoints(request, url, points) {
  const rules = points.filter(([, method]) => request.method === method).map(([name, , path]) => {
    const star = path.endsWith("*");
    const written = star ? path.slice(0, -1) : path;
    const address = asAddress(written);
    const text = decodeOnce(address).split("/").slice(1).map((x) => x.split(";")[0]);
    return { name, star, literal: [written, address], plain: star ? decodeOnce(address).replace(/\/{2,}/g, "/") : joined(text) };
  });
  if (!rules.length) return [];
  const literal = rules.find(({ star, literal: ways }) => ways.some((w) => (star ? url.pathname.startsWith(w) : url.pathname === w)));
  // The owner named this very address: theirs to choose, also where another rule covers it.
  if (literal && !literal.star) return [literal.name];
  // Too long to read (a way to make the middleware run out of time): it may be any of them.
  if (url.pathname.length > MAX_PATH || decodeOnce(decodeOnce(url.pathname)).split("/").length > MAX_SEGMENTS) return rules.map((r) => r.name);
  const { whole, passed } = readings(url.pathname, request.method);
  const found = new Set(literal ? [literal.name] : []);
  // The owner's first rule for each reading. "/checkout/*" is also /checkout: many sites serve both.
  const starts = (rule, reading) => rule.star && (reading.startsWith(rule.plain) || (reading + "/").startsWith(rule.plain));
  for (const reading of whole) {
    const rule = rules.find((r) => starts(r, reading) || (!r.star && reading === r.plain));
    if (rule) found.add(rule.name);
  }
  for (const way of passed) {
    const rule = rules.find((r) => starts(r, way));
    if (rule) found.add(rule.name);
  }
  return [...found];
}

/** A rule's path as it looks in a request's address (other scripts' letters are %-encoded there). */
function asAddress(path) {
  try { return new URL(path.replace(/^\/+/, "/"), "https://x").pathname; } catch { return path; }
}

/** The first decision point this request may be (matchPoints), or null. */
export function matchPoint(request, url, points) {
  return matchPoints(request, url, points)[0] ?? null;
}

/** The visitor's address when the platform itself vouches for it: Vercel overwrites this header, whatever was sent. */
function platformIp(request) {
  return globalThis.process?.env?.VERCEL === "1" ? (request.headers.get("x-vercel-forwarded-for") || "").split(",")[0].trim() : "";
}

/**
 * Middleware that applies the owner's agent rules to every request, with no other code on the site: a blocked agent
 * family gets a 403 (an agent that names itself at its first request; one posing as a browser once ELAH's signed
 * signals name it or call it an agent; what a request calls itself never skips those signals); a search engine is let
 * in when DNS proves its address, and told to come back when DNS can't be asked; at the decision points in `points` guard() screens or holds agents as the
 * owner's capability levels say. It answers /elah/healthz itself, so ELAH Monitor's Controls page sees that the
 * entrance rules and those points are on. Other /elah/* requests and every allowed request go on (undefined).
 * If the gate can't be reached the last entrance list is used; with none, everyone gets in (fail open).
 *
 * Next.js, middleware.js:
 *   export const middleware = createElahMiddleware({ gateUrl: process.env.ELAH_GATE_URL, siteId: process.env.ELAH_SITE_ID,
 *                                                    points: { pay: "POST /checkout*" } });
 *   export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
 * @param {{gateUrl: string, siteId?: string, prefix?: string, points?: Record<string, string>, jwks?: object, secret?: string,
 *          fetchImpl?: typeof fetch, confirmUrl?: string, botScore?: (request: Request) => object|null,
 *          clientIp?: (request: Request) => string|null}} options
 *   clientIp: the visitor's address as your own edge saw it, never a header the visitor can set itself (default: Vercel's
 *   own header on Vercel, else none: a search engine's name then counts for nothing)
 * @returns {(request: Request) => Promise<Response|undefined>}
 */
export function createElahMiddleware({ gateUrl, siteId = globalThis.process?.env?.ELAH_SITE_ID, prefix = "/elah", points = {},
                                       jwks, fetchImpl = (...args) => fetch(...args), confirmUrl, botScore, clientIp = platformIp,
                                       secret = globalThis.process?.env?.ELAH_SECRET } = {}) {
  if (!gateUrl) throw new Error("createElahMiddleware needs gateUrl (for example process.env.ELAH_GATE_URL)");
  const gate = String(gateUrl).replace(/\/+$/, "");
  const decisionPoints = parsePoints(points);
  const health = createElahRoute({ gateUrl: gate, siteId, prefix, fetchImpl, botScore, jwks,
                                   enforces: { entrance: true, points: decisionPoints.map(([name]) => name) } });

  return async function elahMiddleware(request) {
    const url = new URL(request.url);
    if (url.pathname === `${prefix}/healthz`) return health.GET(request);
    if (url.pathname === prefix || url.pathname.startsWith(prefix + "/") || !siteId) return undefined;
    const entry = await accessList(gate, siteId, { jwks, fetchImpl });
    if (entry && Object.values(entry).includes("block")) {
      const ua = request.headers.get("user-agent");
      const signer = request.headers.get("signature-agent");
      const token = cookieValue(request, SIGNALS_COOKIE);
      // The site's own bot score isn't the visitor's to choose: a name it adds doesn't hide that it looks automated.
      const score = typeof botScore === "function" ? botScore(request) : null;
      const stop = entranceStop(entry, ua, signer, null)
        || (score?.automated && !score.verified && entry.other === "block" && "other")
        || (token && entranceStop(entry, ua, signer, await readSignals(gate, siteId, token, { jwks })));
      if (stop) {
        const crawler = await provenCrawler(ua, clientIp(request), { fetchImpl });
        // DNS couldn't be asked: not let in, but told to come back, so a real search engine keeps the page in its index.
        if (crawler === "unknown") {
          return new Response(UNAVAILABLE, { status: 503, headers: {
            "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "retry-after": "120", "x-elah": "crawler-unproven" } });
        }
        if (crawler === "no") return blockedResponse();
      }
    }
    const at = matchPoints(request, url, decisionPoints);
    if (at.length) return (await guard(request, at, { gateUrl: gate, siteId, prefix, jwks, confirmUrl, secret, fetchImpl })) || undefined;
    return undefined;
  };
}
