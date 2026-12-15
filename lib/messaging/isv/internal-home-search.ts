import "server-only";
import { OWNER_SMS } from "@/lib/messaging/owner-sms/program";

// Internal exercise only. Never create an inquiry or accept caller-supplied text.
export const internalPurpose = "internal_home_search_qa" as const;
export const internalVersion = "internal-home-search-qa-v1";

export function internalPreview(recipient: string, contact: string, context: string) {
  if (recipient !== OWNER_SMS.phone || contact !== context) throw Error("internal_context_unavailable");
  return {
    body: "KikRealty: Thanks for your home-search inquiry! I'd be happy to help you explore your options. Reply STOP to opt out or HELP for help.",
    contextVersion: internalVersion,
  };
}

type Limits = {
  test_only: boolean; test_total_micros: number | null; expires_at: string;
  evidence_reference: string;
};

// In addition to the existing exact contact, operation, payload and sender checks.
// The private reference attests to registration scope and this one exercise only.
export function internalLimits(policy: Limits, hash: string, segments: number, now = Date.now()) {
  const remaining = Date.parse(policy.expires_at) - now;
  return policy.test_only === true && segments === 1 &&
    policy.evidence_reference === `${internalVersion}:scope-verified:${hash}` &&
    remaining > 0 && remaining <= 900_000 &&
    Number.isSafeInteger(policy.test_total_micros) && policy.test_total_micros === 5_000_000;
}

export function matchesConsent(internal: boolean, version: string, hash: string) {
  return internal ? version === `${internalVersion}:${hash}` : !version.startsWith("internal-home-search-qa");
}
