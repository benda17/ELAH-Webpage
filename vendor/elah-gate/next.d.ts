export interface ElahRouteOptions {
  gateUrl: string;
  /** Your site id; the gate's /healthz then names this site, which verifies your domain. Default: ELAH_SITE_ID. */
  siteId?: string;
  prefix?: string;
  fetchImpl?: typeof fetch;
  /** The site's own bot-manager result for this request, if it has one (Cloudflare, Vercel BotID...). */
  botScore?: (request: Request) => { vendor?: string; score?: number; automated?: boolean; verified?: boolean } | null;
  /** What the site enforces, for ELAH Monitor's Controls page (createElahMiddleware says it for you). */
  enforces?: { entrance?: boolean; points?: string[] } | string;
  /** A long random text (default: ELAH_SECRET); turns on the screening step at decision points. */
  secret?: string;
  jwks?: { keys: Record<string, unknown>[] };
}

export function createElahRoute(options: ElahRouteOptions): {
  GET: (request: Request) => Promise<Response>;
  POST: (request: Request) => Promise<Response>;
};

export interface GuardOptions {
  gateUrl: string;
  siteId?: string;
  prefix?: string;
  jwks?: { keys: Record<string, unknown>[] };
  /** Where to send a visitor whose person must confirm (default: a built-in 403 page). */
  confirmUrl?: string;
  /** As in createElahRoute. Without it agents are held, and nobody is sent to the screening. */
  secret?: string;
  highRisk?: string[];
  /** For tests: how the gate is asked whether it can screen. */
  fetchImpl?: typeof fetch;
}

/** null to go on; otherwise the response that holds the visitor (303 to the screening, or a 403). */
export function guard(request: Request, point: string | string[], options: GuardOptions): Promise<Response | null>;

export interface ElahMiddlewareOptions extends Omit<ElahRouteOptions, "enforces"> {
  /** Decision points, as in the Cloudflare Worker's ELAH_POINTS: { pay: "POST /checkout*" }. */
  points?: Record<string, string>;
  confirmUrl?: string;
  /** The visitor's address as your own edge saw it, never a header the visitor can set (default: Vercel's own, on Vercel). */
  clientIp?: (request: Request) => string | null;
}

/** Undefined to go on; otherwise the response (a 403 for a blocked agent family, a hold at a decision point). */
export function createElahMiddleware(options: ElahMiddlewareOptions): (request: Request) => Promise<Response | undefined>;

export function blockedResponse(): Response;
export function parsePoints(points: Record<string, string>): [string, string, string][];
export function localPath(path: string | null | undefined, origin: string): string;
/** The ways sites read a path, and the addresses a path with a hidden ".." goes through. */
export function readings(path: string, method?: string): { whole: Set<string>; passed: Set<string> };
/** Every decision point a request may be ([] for none). */
export function matchPoints(request: Request, url: URL, points: [string, string, string][]): string[];
export function matchPoint(request: Request, url: URL, points: [string, string, string][]): string | null;
