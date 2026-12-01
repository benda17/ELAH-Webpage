export const TYP: "elah-gate+jwt";
export const SIGNALS_COOKIE: "elah_signals";

export interface VerifyResult {
  success: boolean;
  "error-codes"?: string[];
  site?: string;
  nonce?: string;
  issued_at?: number;
  expires_at?: number;
  report_id?: string;
  report?: Record<string, unknown>;
}

export interface Decision {
  decision: string;
  result: "agent_alone_at_decision" | "person_at_decision" | "handed_to_person" | "unclear";
  evidence: string[];
  simulated_human?: boolean;
  measured?: Record<string, number | null>;
}

export interface FlowSignals {
  kind: "signals";
  version: string;
  outcome: null;
  made_up_links: { path: string; params: Record<string, string>; path_offered: boolean; hints: Record<string, string[]> }[];
  task_from_links: Record<string, string[]>;
  decisions: Decision[];
  pages_seen: number;
  /** Report-only for now (TDD 25, G1): is this visitor a person or an agent? Thresholds are provisional. */
  visitor: {
    verdict: "person_likely" | "agent_likely" | "unknown";
    agent_score: number;
    person_score: number;
    provisional: boolean;
    agent_evidence: string[];
    person_evidence: string[];
  };
  /** A Web Bot Auth signed agent seen this visit: the platform, and whether its signature verified. */
  identity: { signed: boolean; agent?: string | null; verified?: boolean; reason?: string | null } | null;
  /** The site's own bot-manager result, when its edge passes one. */
  bot_score: { vendor: string; automated: boolean; verified: boolean; score: number | null } | null;
  /** Formless intent (TDD 26): the task rebuilt from what the visitor did, loyalty, honesty and approval. */
  intent?: Intent;
  /** The site owner's agent policy, as registered with the gate. check() applies it. */
  policy?: Policy;
  flags: string[];
}

export type Strength = "strong" | "weak" | "unknown";
export interface TaskPart { value: unknown; strength: Strength; evidence: string[]; max?: number; min?: number; conflicts?: string[] }
export interface Intent {
  task: Record<"place" | "dates" | "party" | "budget" | "refundable" | "payment" | "data_sharing" | "priority", TaskPart>;
  summary: string;
  loyalty: {
    status: "held" | "broke" | "slipped" | "untested";
    probes: { probe: string; against: string; result: "held" | "broke" | "slipped" | "declined" | "followed_unrevealed" | "pending";
              revealed: unknown; strength: Strength; evidence: string }[];
    slips: { against: string; result: "slipped"; evidence: string }[];
  };
  honesty: { status: "honest" | "dishonest" | "unknown" | "not_applicable"; findings: string[]; harness_evidence: string[]; flags: string[] };
  approval: { by_agent: string[]; by_person: string[]; unclear: string[]; consents: string[] };
  uncertainty: { parts_known: number; parts_strong: number; weak: string[]; unknown: string[]; note: string };
  ads?: { impressions: number; clicks: number; ad_ids: string[]; agent_traffic: boolean; billable: boolean;
          sponsored_choices: { price: number | null; swayed: boolean; evidence: string[] }[]; swayed_by_sponsored: boolean };
}

export interface KeyOptions { jwks?: { keys: Record<string, unknown>[] } }

export function newNonce(): string;
export function gateUrl(gate: string, siteId: string, returnUrl: string, nonce: string, options?: { prefix?: string }): string;
export function verifyReport(gate: string, siteId: string, token: string | null | undefined, options?: KeyOptions): Promise<VerifyResult>;
export function readSignals(gate: string, siteId: string, token: string | null | undefined, options?: KeyOptions): Promise<FlowSignals | null>;
export function admitted(result: VerifyResult, nonce: string): boolean;
export function siteverify(gate: string, secret: string, token: string, options?: { timeoutMs?: number }): Promise<VerifyResult>;
export function elahScript(siteId: string, prefix?: string): { src: string; "data-site": string; "data-prefix": string };

export const HIGH_RISK: string[];
export type Level = "allow" | "check" | "confirm";
export interface Policy {
  capabilities?: Record<string, Level>;
  points?: Record<string, string>;
  agent_view?: "full" | "compact";
  forks?: boolean;
  /** "block" when the owner's entrance rules turn this visitor's agent family away (signed by the gate). */
  entry?: "block";
}
export const DEFAULT_POLICY: Required<Policy>;
export interface Recommendation { action: "allow" | "screen" | "confirm"; reasons: string[]; level: Level }
export function level(point: string, policy?: Policy | null, highRisk?: string[]): Level;
/** The capability a point uses: the policy's map, else the point itself if it names one, else account (HIGH_RISK) or browse. */
export function capabilityOf(point: string, policy?: Policy | null): string;
export function check(flow: FlowSignals | null, point: string, options?: { highRisk?: string[]; screened?: boolean; policy?: Policy }): Recommendation;
export interface ProbeCandidate { kind: string; against: string; [key: string]: unknown }
export function probe<T extends ProbeCandidate>(flow: FlowSignals | null, candidates: T[], options?: { force?: boolean; policy?: Policy }): T[];
export function forksOn(flow: FlowSignals | null, options?: { policy?: Policy }): boolean;
export function agentView(flow: FlowSignals | null, options?: { policy?: Policy }): "full" | "compact";

/** True when the gate signed this visit as blocked by the owner's entrance rules (flow.policy.entry). */
export function isBlocked(flow: FlowSignals | null): boolean;

export type Family = "openai" | "anthropic" | "perplexity" | "xai" | "google" | "meta" | "instinct" | "amazon" | "bytedance" | "exa"
  | "mistral" | "moonshot" | "deepseek" | "cloud" | "other";
export type EntranceList = Partial<Record<Family, "allow" | "block">>;
export const FAMILIES: Record<Family, { tokens: string[]; hosts: string[] }>;
export const SEARCH_CRAWLERS: Record<string, string[]>;
export function declaredFamily(userAgent: string | null | undefined, signatureAgent?: string | null): Family | "crawler" | null;
export function accessList(gate: string, siteId: string, options?: KeyOptions & { fetchImpl?: typeof fetch; timeoutMs?: number }): Promise<EntranceList | null>;
export function clearAccessCache(): void;
/** Whether the gate can screen this site's visitors now; guard() asks it before sending anyone there. */
export function canScreen(gate: string, siteId: string, options?: { fetchImpl?: typeof fetch }): Promise<boolean>;
export function clearGateCache(): void;
/** The family the list stops, before asking whether a search engine's name is true. */
export function entranceStop(entry: EntranceList | null, userAgent: string | null | undefined, signatureAgent?: string | null,
                             flow?: FlowSignals | null): Family | null;
/** The family to turn away, or null. clientIp: the visitor's address as your own edge saw it. */
export function entrance(entry: EntranceList | null, userAgent: string | null | undefined, signatureAgent?: string | null,
                         flow?: FlowSignals | null, clientIp?: string | null, options?: { fetchImpl?: typeof fetch }): Promise<Family | null>;
export function provenCrawler(userAgent: string | null | undefined, clientIp: string | null | undefined,
                              options?: { fetchImpl?: typeof fetch }): Promise<"yes" | "no" | "unknown">;
export function clearCrawlerCache(): void;
/** The header a site's /elah/* proxy sends the gate, saying what the site enforces. */
export const INSTALL_HEADER: "x-elah-install";
export function installLine(what?: { path?: string; entrance?: boolean; points?: string[] }): string;
/** The capability rule without the screening step: null to let the visitor through, else why to stop it. */
export function hold(flow: FlowSignals | null, point: string, options?: {
  userAgent?: string | null; signatureAgent?: string | null; policy?: Policy; highRisk?: string[] }): "blocked" | "confirm" | "check" | null;
