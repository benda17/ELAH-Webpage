// ELAH's gate under this site's own address (/elah/*). See lib/elah.ts.
import { createElahRoute } from "@elah/gate/next";
import { ELAH_GATE_URL, ELAH_SITE_ID, elahOn, onElahHost } from "@/lib/elah";

export const dynamic = "force-dynamic";

const elah = elahOn ? createElahRoute({ gateUrl: ELAH_GATE_URL, siteId: ELAH_SITE_ID }) : null;

async function handle(request: Request): Promise<Response> {
  if (elah && onElahHost(request)) return elah.GET(request);
  // The pages are the same on every address, so on a vercel.app one the script tag gets an empty script.
  if (elah && new URL(request.url).pathname === "/elah/static/elah.js") {
    return new Response("", { headers: { "content-type": "text/javascript; charset=utf-8" } });
  }
  return new Response("Not found", { status: 404 });
}

export { handle as GET, handle as POST };
