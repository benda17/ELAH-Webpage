import { createElahMiddleware, wantsJson } from "@elah_security/gate/next";

// Next.js 14. The kit's Next.js 16 form is proxy.js exporting proxy.
// Points are this site's two posts. There is no checkout or signup.
// wantsJson: those posts are fetch(), so a hold is JSON rather than an HTML page.
export const middleware = createElahMiddleware({
  gateUrl: process.env.ELAH_GATE_URL,
  siteId: process.env.ELAH_SITE_ID,
  points: {
    data_sharing: "POST /api/newsletter/subscribe",
    account: "POST /api/demo/request",
  },
  api: wantsJson,
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
