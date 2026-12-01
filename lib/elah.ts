// ELAH (APACT) on this website. Off unless both variables are set, and off on Vercel previews: ELAH only knows this
// site at https://www.elahsecurity.com and refuses every other address. Both are read when the site is built, so a
// change needs a redeploy.
export const ELAH_GATE_URL = (process.env.ELAH_GATE_URL ?? "").trim();
export const ELAH_SITE_ID = (process.env.ELAH_SITE_ID ?? "").trim();

const vercelEnv = process.env.VERCEL_ENV;
export const elahOn = Boolean(ELAH_GATE_URL && ELAH_SITE_ID) && (!vercelEnv || vercelEnv === "production");

/** The one address registered with ELAH. */
export const ELAH_HOST = "www.elahsecurity.com";

/** Production also answers on vercel.app addresses, where ELAH would refuse the visit. Off Vercel any host counts. */
export function onElahHost(request: Request): boolean {
  return !vercelEnv || request.headers.get("host") === ELAH_HOST;
}
