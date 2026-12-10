import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { supabaseAdmin as db } from "@/lib/supabaseAdmin";
import { OWNER_SMS } from "./program";
import { assertOwnerSmsSandbox, loadOwnerSmsStagingContext } from "./confirmation-staging";
import { routingId } from "@/lib/communications/safety";
import { normalizeE164 } from "@/lib/communications/inbound";

const Input = z.object({
  ownerId:z.string(),receiptId:z.string().uuid(),contactId:z.string().uuid(),
  purpose:z.enum(["appointment_reminder","inquiry_follow_up","transaction_update"]),
  contextId:z.string().uuid(),page:z.number().int().min(0).max(100).optional(),
  outcome:z.enum(["accepted","rejected","unknown"]).optional(),
}).strict();

/** No free-text service bypass. This server renders a fixed message from owned facts.
 * It has no live adapter and fails in Production, just like confirmation simulation.
 */
export async function simulateOwnerServiceMessage(value:unknown) {
  const input=Input.parse(value);
  assertOwnerSmsSandbox(input);
  const context=await loadOwnerSmsStagingContext(input);
  if(!context.scopes.service)throw Error("service_scope_required");
  const confirmationKey=routingId(`owner-confirmation:${input.ownerId}:${input.receiptId}`);
  const result=await db.from("audit_logs").select("metadata").eq("owner_id",input.ownerId)
    .eq("id",routingId(`owner-confirmation-result:${confirmationKey}`))
    .eq("action","OWNER_SMS_CONFIRMATION_SIMULATION_RESULT").eq("entity_id",input.receiptId).maybeSingle();
  const proof=result.data?.metadata;
  if(result.error || proof?.mode!=="synthetic" || proof.outcome!=="accepted" ||
      proof.assignmentId!==context.assignment.id || proof.accountSid!==context.assignment.account_sid ||
      proof.fromNumber!==context.assignment.from_number || proof.phone!==context.phone ||
      proof.campaignSid!==context.assignment.campaign_sid || proof.messagingServiceSid!==context.assignment.messaging_service_sid || proof.brandSid!==context.assignment.brand_sid ||
      proof.confirmationVersion!==OWNER_SMS.version || proof.scope?.service!==true ||
      !/^SM[0-9a-f]{32}$/i.test(proof.phoneControlEvent || ""))
    throw Error("completed_confirmation_required");
  let content:string,contextVersion:string;
  if(input.purpose==="appointment_reminder") {
    const event=await db.from("calendar_events").select("contact_id,starts_at,metadata")
      .eq("owner_id",input.ownerId).eq("id",input.contextId).maybeSingle();
    const start=Date.parse(event.data?.starts_at || "");
    if(event.error || event.data?.contact_id!==input.contactId || event.data.metadata?.status!=="scheduled" ||
        !event.data.metadata?.version || !Number.isFinite(start) || start<context.now || start-context.now>30*86400000)
      throw Error("appointment_context_unavailable");
    // No client title, description, listing URL, offer or arbitrary message is copied.
    content=`Reminder: your requested real estate appointment is scheduled for ${new Date(start).toISOString()} (UTC).`;
    contextVersion=String(event.data.metadata.version);
  } else if(input.purpose==="inquiry_follow_up") {
    const inquiry=await db.from("inbound_communications").select("contact_id,from_number,kind,status,classification,created_at,provider_id")
      .eq("owner_id",input.ownerId).eq("id",input.contextId).maybeSingle();
    const created=Date.parse(inquiry.data?.created_at || "");
    if(inquiry.error || inquiry.data?.contact_id!==input.contactId || inquiry.data.kind!=="sms" || inquiry.data.status!=="received" ||
       normalizeE164(inquiry.data.from_number || "")!==context.phone ||
       !["Question","Appointment request"].includes(inquiry.data.classification || "") ||
       !/^SM[0-9a-f]{32}$/i.test(inquiry.data.provider_id || "") || !Number.isFinite(created) || created>context.now || context.now-created>30*86400000)
      throw Error("inquiry_context_unavailable");
    content="Following up on your real estate inquiry. Please contact Kikzeny if you still need assistance.";
    contextVersion=String(inquiry.data.provider_id);
  } else {
    const transaction=await db.from("business_growth_records").select("record_type,payload,version")
      .eq("owner_id",input.ownerId).eq("id",input.contextId).maybeSingle();
    const record=transaction.data;
    if(transaction.error || record?.record_type!=="revenue" || record.payload?.contactId!==input.contactId || record.payload?.currency!=="USD" || typeof record.payload.reference!=="string" || record.payload.reference.trim().length<3 ||
       !["pending","closed"].includes(record.payload?.status || "") ||
       (record.payload.status==="closed" && (record.payload.actualConfirmed!==true || !Number.isFinite(Date.parse(record.payload.actualCloseDate || "")) || Date.parse(record.payload.actualCloseDate)>context.now)) ||
       !Number.isInteger(record.version) || record.version<1)
      throw Error("transaction_context_unavailable");
    content=`Your recorded real estate transaction status is ${record.payload.status==="pending"?"pending closing":"closed"}. Contact Kikzeny for details.`;
    contextVersion=String(record.version);
  }
  const body=`${OWNER_SMS.legalName}: ${content} Reply STOP to opt out or HELP for help.`;
  const key=routingId(`owner-service:${input.ownerId}:${context.assignment.id}:${input.receiptId}:${input.purpose}:${input.contextId}:${contextVersion}`);
  const hash=createHash("sha256").update(body).digest("hex");
  const claim=await db.from("audit_logs").insert({id:key,owner_id:input.ownerId,action:"OWNER_SMS_SERVICE_SIMULATION_RESERVED",entity_type:"owner_sms_consent",entity_id:input.receiptId,
    metadata:{mode:"synthetic",purpose:input.purpose,contextId:input.contextId,contextVersion,payloadHash:hash,assignmentId:context.assignment.id,sendingAuthorized:false}});
  if(claim.error?.code==="23505") {
    const prior=await db.from("audit_logs").select("metadata").eq("owner_id",input.ownerId).eq("id",key).eq("action","OWNER_SMS_SERVICE_SIMULATION_RESERVED").maybeSingle();
    if(prior.error || prior.data?.metadata.payloadHash!==hash)throw Error("service_operation_conflict");
    return {status:"duplicate",sendingAuthorized:false} as const;
  }
  if(claim.error)throw Error("service_reservation_unavailable");
  const outcome=input.outcome??"accepted";
  const saved=await db.from("audit_logs").insert({id:routingId(`owner-service-result:${key}`),owner_id:input.ownerId,action:"OWNER_SMS_SERVICE_SIMULATION_RESULT",entity_type:"owner_sms_consent",entity_id:input.receiptId,
    metadata:{mode:"synthetic",outcome,purpose:input.purpose,contextId:input.contextId,payloadHash:hash,sendingAuthorized:false}});
  if(saved.error)throw Error("service_outcome_unknown_do_not_retry");
  return {status:`simulated_${outcome}`,body,classification:"service",purpose:input.purpose,sendingAuthorized:false} as const;
}
