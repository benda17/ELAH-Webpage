// robots.txt as a route handler: Next's robots.ts has no field for the Content-Signal line (contentsignals.org).
// Content-Signal: search and AI answers may use the site; training on it is not allowed.
export const dynamic = "force-static";

const BODY = `User-Agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /
Disallow: /api/
Disallow: /elah/

Sitemap: https://www.elahsecurity.com/sitemap.xml
`;

export function GET() {
  return new Response(BODY, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
