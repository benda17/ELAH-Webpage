import { rateLimited } from "./rate-limit";

const PRODUCTION_FOUNDER = "https://elahfounderplatform.vercel.app";

/** The forms send a few short fields (the longest is a 500-character note), so this is generous. */
const MAX_BODY_BYTES = 8 * 1024;
/** Posts one address may make to one form within the window. */
const LIMIT = 8;
const WINDOW_MS = 10 * 60 * 1000;
const UPSTREAM_TIMEOUT_MS = 10_000;

/**
 * Where the forms are forwarded. Null on a preview (or `vercel dev`) deployment with no FOUNDER_API_ORIGIN:
 * those must not write to the production founder dashboard.
 */
export function founderApiOrigin(): string | null {
  const explicit = process.env.FOUNDER_API_ORIGIN?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  if (!process.env.VERCEL) return "http://localhost:3001";
  const stage = process.env.VERCEL_ENV;
  return stage && stage !== "production" ? null : PRODUCTION_FOUNDER;
}

function refuse(status: number, error: string, headers?: Record<string, string>): Response {
  return Response.json({ ok: false, error }, { status, headers });
}

/** The body as text, or null if it is longer than `max` bytes. Reads no further than that. */
async function readCapped(request: Request, max: number): Promise<string | null> {
  if (Number(request.headers.get("content-length")) > max) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

/** True when a browser says the post comes from another website. Scripts send no Origin: the rate limit covers them. */
function crossSite(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

/** The visitor's address as the host's edge reports it. Vercel sets these itself, so a visitor can't choose them. */
function clientAddress(request: Request): string {
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    "unknown"
  );
}

export async function proxyFounderPost(
  path: string,
  request: Request,
): Promise<Response> {
  if (crossSite(request)) return refuse(403, "This form can only be sent from this website.");
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return refuse(415, "Send the form as JSON.");
  }

  const wait = rateLimited(`${path} ${clientAddress(request)}`, LIMIT, WINDOW_MS);
  if (wait) {
    return refuse(429, "Too many attempts. Please try again in a few minutes.", { "Retry-After": String(wait) });
  }

  let body: string | null;
  try {
    body = await readCapped(request, MAX_BODY_BYTES);
    if (body === null) return refuse(413, "That is too long. Please shorten it and try again.");
    const parsed: unknown = JSON.parse(body);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
  } catch {
    return refuse(400, "Invalid JSON body.");
  }

  const origin = founderApiOrigin();
  if (!origin) return refuse(503, "Sign-ups are turned off on preview deployments.");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const bypass = process.env.FOUNDER_PROTECTION_BYPASS?.trim();
  if (bypass) {
    headers["x-vercel-protection-bypass"] = bypass;
  }

  try {
    const upstream = await fetch(`${origin}${path}`, {
      method: "POST",
      headers,
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "application/json",
      },
    });
  } catch {
    return refuse(502, "Could not reach the signup service.");
  }
}
