import "server-only";
import { createHash } from "node:crypto";
import { supabaseAdmin as db } from "@/lib/supabaseAdmin";
import { isLiveOutboundAllowed } from "@/lib/billing/live-outbound";
import { assertCanSendChannel } from "@/lib/billing/plan-limits";
import { isLiveProvidersConfigured } from "@/lib/providers/registry";
import { loadWorkspaceSettings } from "@/lib/settings/load-workspace";
import { previewSequence } from "./sequence-preview";
import { evaluateEligibility } from "@/lib/compliance";
import { ownerSmsConsentIssue } from "@/lib/messaging/owner-sms/store";
import { ownedRows } from "@/lib/delivery/owned-rows";
import type { MergeFieldContact } from "./merge-fields";
import { resolveCredential } from "@/lib/messaging/isv/service";

/** Read-only review. Never enrolls, schedules, changes provider mode or contacts a provider. */
export async function reviewCampaignLaunch(owner: string, id: string, env: NodeJS.ProcessEnv = process.env) {
  const campaignResult = await db.from("campaigns").select("*").eq("owner_id", owner).eq("id", id).maybeSingle();
  if (campaignResult.error || !campaignResult.data) throw Error("Campaign could not be verified.");
  const campaign = campaignResult.data;
  const steps = (await ownedRows<{id:string;type:string;title:string;description?:string;delay_minutes:number;time_label?:string;step_order:number;voice_asset_id?:string|null;conditions?:{voiceAssetId?:string}}>("campaign_steps", "*", owner, id)).sort((a,b)=>a.step_order-b.step_order);
  const recipients = await ownedRows<{id:string;contact_id:string;eligibility_status:string;delivery_status:string;created_at:string}>("campaign_recipients", "id,contact_id,eligibility_status,delivery_status,created_at", owner, id);
  const audience = recipients.filter(r => r.delivery_status !== "removed");
  const eligible = audience.filter(r => r.eligibility_status === "eligible");
  const channels = [...new Set(steps.map(s => String(s.type)))];
  const issues: string[] = [];
  if (env.CAMPAIGN_GUIDED_LAUNCH_ENABLED !== "true") issues.push("Campaign launch setup is being completed by MyARI support. Draft editing and audience review remain available.");
  if (!isLiveOutboundAllowed()) issues.push("Messaging is not available yet. MyARI support must complete platform setup.");
  if (!steps.length) issues.push("Add at least one step in Edit Campaign.");
  if (!eligible.length) issues.push("Add contacts with the required permission before launching.");
  const configured = isLiveProvidersConfigured();
  for (const channel of channels) {
    if (["sms", "email", "voicemail"].includes(channel)) {
      if (!configured[channel as "sms" | "email" | "voicemail"]) issues.push(`${channel === "sms" ? "SMS" : channel === "email" ? "Email" : "Voicemail"} setup is required. Contact MyARI support.`);
      const allowance = await assertCanSendChannel(owner, channel as "sms" | "email" | "voicemail");
      if (!allowance.ok) issues.push(`Your ${channel} allowance or subscription needs review before launch.`);
    } else if (!["task", "callback", "wait"].includes(channel)) issues.push("A step uses a channel that is not available. Edit the campaign; no steps will be skipped automatically.");
  }
  const { workspace, profile, brandKit } = await loadWorkspaceSettings(owner, { outbound: true });
  const timezone = profile.timezone;
  if (channels.includes("voicemail")) {
    const voiceIds = steps.filter(s => s.type === "voicemail").map(s => s.voice_asset_id || s.conditions?.voiceAssetId || campaign.voice_asset_id).filter(Boolean);
    if (voiceIds.length !== steps.filter(s => s.type === "voicemail").length) issues.push("Voicemail recording required. Attach a recording to every voicemail step.");
    if (voiceIds.length) {
      const voices = await db.from("voice_assets").select("id,approved,storage_path").eq("owner_id", owner).in("id", [...new Set(voiceIds)]);
      if (voices.error || voiceIds.some(id => !voices.data?.some(v => v.id === id && v.approved))) issues.push("Review and approve the required voicemail recordings.");
    }
  }
  let smsAssignment: Record<string, unknown> | null = null;
  if (channels.includes("sms")) {
    const a = await db.from("isv_sms_assignments").select("*").eq("owner_id", owner).eq("active", true).maybeSingle();
    smsAssignment = a.data;
    if (env.MANAGED_SMS_PILOT_ENABLED !== "true" || a.error || !a.data?.messaging_enabled || a.data.registration_status !== "approved" || a.data.verification_source !== "twilio_api" || !a.data.number_associated || !a.data.verified_at || Date.parse(a.data.verified_at) < Date.now() - 86400000 || Date.parse(a.data.verified_at) > Date.now()) issues.push("SMS setup or carrier approval is pending. This campaign will remain paused until its sender is approved.");
    if (a.data) {
      const business = await db.from("isv_sending_businesses").select("verified_at,customer_profile_sid").eq("owner_id", owner).eq("id", a.data.business_id).maybeSingle();
      if (business.error || !business.data?.verified_at || !business.data.customer_profile_sid) issues.push("The responsible SMS business still needs verification.");
      try { await resolveCredential(owner, a.data.account_sid); }
      catch { issues.push("Secure SMS connection setup needs attention from MyARI support."); }
    }
  }
  const audienceFacts: unknown[] = [];
  let contactsNeedingReview = 0;
  let firstScheduledAt: string | null = null;
  for (let offset = 0; offset < eligible.length; offset += 100) {
    const batch = eligible.slice(offset, offset + 100);
    const ids = batch.map(r => r.contact_id).filter(Boolean);
    const [contacts, consents, replies] = await Promise.all([
      ownedRows<Parameters<typeof evaluateEligibility>[0] & MergeFieldContact & {id:string}>("contacts", "*", owner, undefined, {id:ids}),
      ownedRows<{id:string;contact_id:string;status:string;consent_date?:string|null;source?:string|null;proof_reference?:string|null;created_at:string}>("consent_records", "*", owner, undefined, {contact_id:ids}),
      ownedRows<{id:string;contact_id:string;occurred_at:string;event_type:string}>("engagement_events", "id,contact_id,occurred_at,event_type", owner, undefined, {contact_id:ids,event_type:["replied","callback","opt_out"]}),
    ]);
    for (const r of batch) {
      const c = contacts.find(c => c.id === r.contact_id);
      let blocked = !c;
      if (c) {
        const consent = consents.filter(x => x.contact_id === c.id).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)).slice(0, 1);
        audienceFacts.push([c, consent]);
        const permission = evaluateEligibility({ ...c, consent_records: consent });
        if (permission.issues.some(i => workspace.requireConsentProof || i !== "Missing consent proof/reference")) blocked = true;
        if (replies.some(e => e.contact_id === c.id && ["replied","callback","opt_out"].includes(e.event_type) && Date.parse(e.occurred_at) >= Date.parse(r.created_at))) blocked = true;
        const previews = previewSequence(steps, { contact: c, agentName: workspace.defaultSenderName || profile.fullName, agentPhone: profile.phone, agentEmail: brandKit?.email, zillowReviewUrl: brandKit?.zillowReviewUrl, businessAddress: brandKit?.address, marketArea: c.preferred_area || undefined, city: c.preferred_area || undefined, brokerage: workspace.name, timezone }, r.created_at);
        for (const preview of previews) if (preview.scheduledAt && (!firstScheduledAt || preview.scheduledAt < firstScheduledAt)) firstScheduledAt = preview.scheduledAt;
        if (previews.some(p => !p.ok)) blocked = true;
        if (channels.includes("sms")) {
          if (await ownerSmsConsentIssue(owner, c.phone || "")) blocked = true;
          const phone = String(c.phone || "").replace(/\D/g, "");
          const e164 = `+${phone.length === 10 ? "1" : ""}${phone}`;
          const suppression = await db.from("communication_suppressions").select("phone").eq("owner_id", owner).eq("phone", e164).eq("channel", "sms").limit(1);
          const scopedSuppression = await db.from("isv_sms_suppressions").select("phone").eq("owner_id", owner).eq("business_id", smsAssignment?.business_id || "00000000-0000-0000-0000-000000000000").eq("phone", e164).limit(1);
          const scoped = await db.from("isv_sms_consent").select("status,proof_reference,disclosure_version,source,captured_at").eq("owner_id", owner).eq("business_id", smsAssignment?.business_id || "00000000-0000-0000-0000-000000000000").eq("contact_id", c.id).eq("phone", e164).eq("campaign_sid", smsAssignment?.campaign_sid || "").eq("purpose", smsAssignment?.approved_purpose || "").order("captured_at", { ascending: false }).order("created_at", { ascending: false }).limit(1);
          const grant = scoped.data?.[0];
          if (suppression.error || suppression.data?.length || scopedSuppression.error || scopedSuppression.data?.length || scoped.error || grant?.status !== "granted" || !grant.proof_reference || !grant.disclosure_version || !grant.source || Date.parse(grant.captured_at) > Date.now()) blocked = true;
        }
      }
      if (blocked) contactsNeedingReview++;
    }
  }
  if (audience.length !== eligible.length) issues.push("Review contacts needing attention in Audience. Remove them explicitly from this campaign or resolve their eligibility; no audience is silently excluded.");
  if (contactsNeedingReview) issues.push(`${contactsNeedingReview} selected ${contactsNeedingReview === 1 ? "contact needs" : "contacts need"} review for permission, replies, destination or missing message information. No contacts or steps will be silently excluded.`);
  const token = createHash("sha256").update(JSON.stringify([owner, campaign.id, campaign.updated_at, steps, audience, audienceFacts, {timezone,quietHoursStart:workspace.quietHoursStart,quietHoursEnd:workspace.quietHoursEnd,sender:workspace.defaultSenderName||profile.fullName,phone:profile.phone,email:brandKit?.email,brokerage:workspace.name}, smsAssignment])).digest("hex");
  return { campaign, token, ready: issues.length === 0, issues: [...new Set(issues)], channels, audienceCount: audience.length, eligibleCount: eligible.length, attentionCount: audience.length - eligible.length + contactsNeedingReview, stepCount: steps.length, firstScheduledAt, durationDays: Math.max(1, ...steps.map(s => Math.floor((s.delay_minutes || 0) / 1440) + 1)), timezone, quietHoursStart: workspace.quietHoursStart, quietHoursEnd: workspace.quietHoursEnd, updatedAt: campaign.updated_at };
}
