import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { supabaseAdmin as db } from "@/lib/supabaseAdmin";
import { normalizeE164 } from "@/lib/communications/inbound";
import { OWNER_SMS, OWNER_SMS_DISCLOSURES } from "./program";
export const OWNER_SMS_OWNER_ID = "user_3K3RSKGuUrGj35waMWovWke7S9K";
function assertStorageEnvironment() {
  const expected =
    process.env.VERCEL_ENV === "production"
      ? "qlochlyyimulyzzrzyac.supabase.co"
      : "jojgdfpmaxvbhobjrsbm.supabase.co";
  let host = "";
  try {
    host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || "").hostname;
  } catch {}
  if (host !== expected) throw Error("storage_environment_mismatch");
}
export const SUBMITTED = "OWNER_SMS_CONSENT_SUBMITTED";
export const REVIEWED = "OWNER_SMS_CONSENT_REVIEWED";
export const Submission = z
  .object({
    requestId: z.string().uuid(),
    phone: z.string().max(32),
    service: z.boolean(),
    marketing: z.boolean(),
    version: z.literal(OWNER_SMS.version),
    website: z.string().max(0).optional(),
  })
  .strict();
export type SubmissionBody = z.infer<typeof Submission>;
export function evidence(body: SubmissionBody) {
  const phone = normalizeE164(body.phone);
  if (!phone || !/^\+1\d{10}$/.test(phone)) throw Error("invalid_phone");
  const proof = {
    program: OWNER_SMS.slug,
    sender: OWNER_SMS.legalName,
    phone,
    service: body.service,
    marketing: body.marketing,
    version: OWNER_SMS.version,
    source: `https://www.myari.io${OWNER_SMS.path}`,
    disclosures: OWNER_SMS_DISCLOSURES,
    status:
      body.service || body.marketing ? "submitted_unverified" : "declined",
    phoneControlVerified: false,
    sendingAuthorized: false,
  };
  return {
    ...proof,
    digest: createHash("sha256").update(JSON.stringify(proof)).digest("hex"),
  };
}
export async function recordSubmission(body: SubmissionBody) {
  assertStorageEnvironment();
  const metadata = evidence(body);
  const row = {
    id: body.requestId,
    owner_id: OWNER_SMS_OWNER_ID,
    action: SUBMITTED,
    entity_type: "owner_sms_consent",
    entity_id: body.requestId,
    metadata,
  };
  const recent = await db
    .from("audit_logs")
    .select("id")
    .eq("owner_id", OWNER_SMS_OWNER_ID)
    .eq("action", SUBMITTED)
    .contains("metadata", { phone: metadata.phone })
    .gte("created_at", new Date(Date.now() - 60000).toISOString())
    .limit(4);
  if (recent.error) throw Error("storage_unavailable");
  // Bound ordinary repeated submissions. Infrastructure rate limits are still required for abuse.
  if (
    (body.service || body.marketing) &&
    (recent.data ?? []).length >= 4 &&
    !recent.data.some((x) => x.id === body.requestId)
  )
    throw Error("rate_limited");
  const saved = await db.from("audit_logs").insert(row);
  if (saved.error?.code === "23505") {
    const previous = await db
      .from("audit_logs")
      .select("metadata")
      .eq("owner_id", OWNER_SMS_OWNER_ID)
      .eq("action", SUBMITTED)
      .eq("id", body.requestId)
      .maybeSingle();
    if (previous.error || previous.data?.metadata?.digest !== metadata.digest)
      throw Error("request_conflict");
  } else if (saved.error) throw Error("storage_unavailable");
  return {
    receiptId: body.requestId,
    saved: true,
    consentSelected: body.service || body.marketing,
    sendingAuthorized: false,
    phoneControlVerified: false,
  };
}
/** Conservative transport policy: unclassified campaign/manual SMS requires marketing scope.
 * Existing contact consent, DNC, STOP, provider, registration and outbound gates still apply. */
export async function ownerSmsConsentIssue(
  owner: string,
  destination: string,
): Promise<string | null> {
  if (owner !== OWNER_SMS_OWNER_ID) return null;
  try {
    assertStorageEnvironment();
  } catch {
    return "Sender consent storage environment could not be verified.";
  }
  const phone = normalizeE164(destination);
  if (!phone) return "Sender-specific SMS consent could not be verified.";
  const submitted = await db
    .from("audit_logs")
    .select("id,metadata")
    .eq("owner_id", owner)
    .eq("action", SUBMITTED)
    .contains("metadata", { phone, program: OWNER_SMS.slug })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();
  const row = submitted.data;
  if (
    submitted.error ||
    !row ||
    row.metadata?.marketing !== true ||
    row.metadata?.version !== OWNER_SMS.version ||
    row.metadata?.sender !== OWNER_SMS.legalName
  )
    return "Reviewed sender-specific marketing SMS consent is required. Existing CRM consent alone is insufficient.";
  const reviewed = await db
    .from("audit_logs")
    .select("metadata")
    .eq("owner_id", owner)
    .eq("action", REVIEWED)
    .eq("entity_id", row.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const proof = reviewed.data?.metadata;
  if (
    reviewed.error ||
    proof?.verified !== true ||
    proof?.digest !== row.metadata.digest ||
    proof?.phone !== phone
  )
    return "This SMS consent submission requires verified supporting evidence before sending.";
  return null;
}
export async function reviewSubmission(
  actor: string,
  body: {
    receiptId: string;
    verified: boolean;
    method: string;
    reference: string;
  },
) {
  if (actor !== OWNER_SMS_OWNER_ID) throw Error("forbidden");
  assertStorageEnvironment();
  const result = await db
    .from("audit_logs")
    .select("metadata")
    .eq("owner_id", actor)
    .eq("action", SUBMITTED)
    .eq("id", body.receiptId)
    .maybeSingle();
  if (result.error) throw Error("storage_unavailable");
  if (!result.data) throw Error("not_found");
  const written = await db.from("audit_logs").insert({
    owner_id: actor,
    action: REVIEWED,
    entity_type: "owner_sms_consent",
    entity_id: body.receiptId,
    metadata: {
      actor,
      verified: body.verified,
      method: body.method,
      reference: body.reference,
      digest: result.data.metadata.digest,
      phone: result.data.metadata.phone,
      program: OWNER_SMS.slug,
      sendingAuthorized: false,
    },
  });
  if (written.error) throw Error("storage_unavailable");
  return { saved: true, sendingAuthorized: false };
}
