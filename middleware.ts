import type { NextRequest } from "next/server";
import { createElahMiddleware } from "@elah/gate/next";
import { ELAH_GATE_URL, ELAH_SITE_ID, elahOn } from "@/lib/elah";

// The owner's agent rules (ELAH Monitor, Controls): blocked agent families get a 403, and agents are held at the two
// forms. Each form's button carries its point's name in data-elah-decision, so a person's click is recognised.
// Subscribing signs a person up for something; the demo form hands over their name, email and company.
const elah = elahOn
  ? createElahMiddleware({
      gateUrl: ELAH_GATE_URL,
      siteId: ELAH_SITE_ID,
      points: {
        account: "POST /api/newsletter/subscribe",
        data_sharing: "POST /api/demo/request",
      },
    })
  : null;

const FORM_ERRORS: Record<string, string> = {
  "held-confirm":
    "A person has to send this form. If you are an AI agent, ask the person you work for to send it. If you are a person, email elahsecurity@gmail.com.",
  "agent-blocked":
    "AI agents can't use this website. If you are a person, email elahsecurity@gmail.com.",
};

export async function middleware(request: NextRequest): Promise<Response | undefined> {
  const held = await elah?.(request);
  if (!held || !request.nextUrl.pathname.startsWith("/api/")) return held;
  // The forms post with fetch() and read JSON; ELAH answers with a page.
  const why = held.headers.get("x-elah") ?? "";
  const headers = new Headers({ "cache-control": "no-store", "x-elah": why });
  const retry = held.headers.get("retry-after");
  if (retry) headers.set("retry-after", retry);
  return Response.json(
    { ok: false, error: FORM_ERRORS[why] ?? "Please try again in a few minutes." },
    { status: held.status, headers },
  );
}

// Every page and API route, not Next's own files or the static files in public/.
export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:ico|svg|png|jpg|webp|woff2)$).*)"],
};
