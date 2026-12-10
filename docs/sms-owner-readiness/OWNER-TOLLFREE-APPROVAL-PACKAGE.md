# Consolidated owner entitlement and toll-free recovery approval package

10 December 2026. **NO-GO for live activation. Staging compatibility implemented/tested;
no Production deployment, persistent migration, provider/credential/flag/billing changes or sends.**
PR #87 remains authoritative; #86 stays closed and #84 untouched.

## A. Account audit and recommendation

Full evidence: [Owner and hello entitlement audit](OWNER-AND-TEAM-ENTITLEMENT-AUDIT.md).
Personal owner incurred all 297 trial_sms_limit failures on 9–17 October. hello's earliest retained
application record is 3 November, classified Growth/trialing; its latest saved status is canceled.
Personal latest saved status is also Growth/canceled. Separate Stripe customer mappings and per-Clerk
owner usage exist. No causal team-creation hook, pooled usage or automatic billing/sender remapping found.
These are saved records, NOT current Stripe status or verified Clerk creation dates.

The Growth editing pilot explicitly covers both IDs. It confers no messaging/AI allowance.
Configured Growth ceilings are 750 SMS / 250 voicemail / 1,000 emails per month; trial 25 / 5 / 50.
December recorded owner meter usage is zero across those channels. No AI usage rows or adjustments.
AI eligibility requires current provider/flag evidence; no universal founder exemption found.

Recommendation: complimentary founder CRM permissions should be explicit audited feature grants,
not a fabricated paid subscription. Keep Stripe/billing truth, hello's settings and completed
contact override unchanged. No unlimited provider access. Proposed initial personal-owner pilot:
10 SMS segments/day and 100/month, no overages, one-contact acceptance first; NOT configured here.
A reliable deduplicated segment/submission meter and approved provider spend ceiling are required
before calling this a cost cap. Do not derive billed costs from the retail $0.03 rate or lifecycle
event counts. Email, voicemail and AI remain unchanged pending separate approved usage budgets.

Outstanding read-only owner/admin action: obtain authoritative current Stripe status/plan/trial
start/end and AI tier, plus Clerk createdAt/membership for the two known IDs, via existing secure
Production execution or provider Console. Existing server functions readSubscriptionStatus and
aiEntitlement perform the applicable read-only Stripe lookups. No credentials should enter chat.
Do not grant or change entitlements until the owner approves the resulting exact correction.

## B. Exact compatibility changes in PR #87

- Add `registration_kind` and `tollfree_verification_sid` to existing sender assignment records.
- Store HH references independently in existing consent ledger; local campaign_sid remains for
  A2P records and is null for toll-free. No HH is stored as BN/QE or borrowed from the 760 campaign.
- Keep all existing A2P approval requirements. Toll-free is restricted in code and SQL to this
  owner, +18339977884, HH778d7e5e2b869c6212035c6ac543808c and service purpose; BN/QE must be null.
- Extend the existing atomic claim to use matching HH-backed service consent for toll-free while
  retaining existing locking, DNC, suppression, dispatch uniqueness and audit protections.
- Use the existing encrypted owner credential resolver and Twilio adapter. Direct From sending
  is supported when the existing toll-free PN is not in a Messaging Service; no new MG is created.
  If an MG is specified, provider evidence must prove PN pool membership. Status callback mandatory
  for recovery dispatch. No changes to global TWILIO_FROM_NUMBER.
- Add a GET-only toll-free verification branch: exact HH/account/PN/phone/legal business/website,
  approved purpose and opt-in references, actual PN SMS capability, optional MG membership.
  Official Twilio SDK status is TWILIO_APPROVED, not UI shorthand Approved. Strict missing/mismatched
  fields fail closed, including a registration for a different legal business or marketing purpose.
- Refresh always leaves messaging_enabled=false. Unknown provider outcomes keep dispatch reserved;
  existing adapter has no automatic retry. Ordinary/unclassified/promotional traffic keeps the
  marketing gate and cannot use this service-only assignment.

The SDK source reviewed was Twilio's official twilio-node
src/rest/messaging/v1/tollfreeVerification.ts (read from GitHub). No authenticated Twilio API calls
were made. Actual HH/PN/account/business details still require owner/Work provider evidence.

## C. Exact proposed Production SQL and order (not approved/executed)

Existing four SMS infrastructure migrations must already be present; do not rerun them.
Current staging AND Production existing claim body MD5: 105683c32dd678968c670d329e39b526,
SECURITY INVOKER, EXECUTE restricted to postgres/service_role. This matched repository source.
Before execution recheck that baseline and existing constraint names; stop on drift.

1. [owner_tollfree_compatibility.sql](proposed/owner_tollfree_compatibility.sql)
   SHA-256 `a0385d14906d7853ef6352d7541656cc89fb49352868f8b30c981fbc8e88dd05`.
   Adds fields, conditional approval/reference checks and one partial index, and replaces the
   claim with one purpose-aware overload and a backward-compatible six-argument wrapper. Generic calls reject toll-free, preventing old-code rollback from authorizing it. One existing NOT NULL
   and approval CHECK are replaced by stricter mutually exclusive A2P/toll-free checks. Existing
   rows retain A2P defaults. No existing consent status, usage, records or grants are changed.
2. [owner_sms_purpose_claim.sql](proposed/owner_sms_purpose_claim.sql)
   SHA-256 `9844f39f4780b2f54a175b05a50c2709f6f5c20e2ca76733c5594d89aef8aab2`.
   Restricted SECURITY INVOKER wrapper binds purpose under a row lock and delegates to the purpose-aware claim.
   If already installed from an approved deployment, compare exact definition; never blindly rerun.
3. Deploy only the reconciled, CI-passing PR87 head after required repository reviews and approval.
   New code selects the new fields: SQL must precede code. No automatic schema push.

Production backup/recovery freshness and exact effective deployment env must be reverified at that
future execution. Older December 9 backup evidence is not a claim of current recovery readiness.

## D. Required sender, consent and callback configuration — proposal only

- OWNER_TOLLFREE_RECOVERY_ENABLED=false (new, absent defaults false).
- OWNER_SMS_SERVICE_ENABLED=false (existing PR87 flag; no change).
- Keep MANAGED_MESSAGING_SETUP_ENABLED, MANAGED_SMS_REGISTRATION_ENABLED,
  MANAGED_SMS_PILOT_ENABLED, MANAGED_SMS_WEBHOOKS_ENABLED false.
- Preserve existing ALLOW_LIVE_OUTBOUND value for unrelated email/voicemail; no global flag flip.
- Existing global Twilio bindings remain unchanged. A future approved installation must bind the
  EXISTING account credential securely to the owner through existing encrypted storage; never copy
  Production credentials into staging or return them in chat. No new credentials or rotation.
- Private assignment: known owner; existing verified business; from +18339977884; actual AC/PN from
  provider evidence; HH above; registration_kind=toll_free; approved_purpose=service; BN/QE null;
  MG null for verified direct-number mode or actual existing verified MG only. Messaging disabled.
  Never borrow the 760 MG/BN/QE without verifying an actual relationship. One-active-owner constraint
  stays intact. No automatic sender failover. 760 carrier review remains untouched.
- Consent: exact registered legal sender and actual context; separate selected/reviewed service
  and marketing scopes; HH-backed service evidence only after legitimate consent/review. No bulk
  promotion of existing contacts. STOP/DNC/shared holds remain monotonic; START grants nothing.
- Proposed signed inbound endpoint: https://www.myari.io/api/webhooks/twilio/sms.
  Proposed signed delivery callback: https://www.myari.io/api/messaging/isv/delivery.
  DELIVERY_EVIDENCE_ENABLED=true and APP_BASE_URL=https://www.myari.io would be required for recovery,
  subject to explicit approval and compatibility review of other consumers. No changes made.
- Actual current PN/MG/TwiML App incoming URL precedence, status callbacks and Advanced Opt-Out/HELP
  must be inspected before any routing change. The route's managed/legacy switch is GLOBAL; map and
  verify all affected receivers before enabling it. Do not break 760/other integrations.
- The legacy inbound ingestion RPC is absent; retaining legacy mode requires a separate exact
  compatibility repair. The managed route uses existing isv_receive_sms instead.

## E. Tests and limitations

- 30 new synthetic checks: exact HH identity/purpose/status, foreign owner/account/number, missing
  opt-in evidence, optional MG association, flag-off no calls, and actual Twilio adapter direct From
  without MG + correct delivery callback. All HTTP replaced with synthetic responses.
- Existing owner, ISV and disabled-path suites passed; full local suite and final CI recorded
  separately when complete. Typecheck passed; lint zero errors, seven pre-existing warnings.
- Actual hosted staging rollback rehearsal of BOTH exact SQL files: HH service claim succeeded
  without BN/QE/MG; generic/unclassified, marketing/foreign owner/duplicate denied; STOP denied dispatch; START did not
  restore permission; null/null consent reference rejected; service-role consent UPDATE/DELETE
  and anon function execution denied. All 11 SMS tables retain RLS.
- Post-rollback: new schema absent, test contacts/assignments absent. No persistent migration or
  actual consent/provider evidence installed. This is not authenticated live SMS acceptance.
- PR87 public verified enrollment and real recurring confirmation transport remain unfinished.
  Immediate confirmation policy is not resolved by a delayed JOIN assumption. See
  PRODUCTION-INTEGRATION-GATE.md; no Production-capable claim or automatic activation.

## F. Controlled live acceptance — only after separate explicit authorization

Provider evidence must establish current Approved HH, the correct registered legal sender and
permitted Customer Care scope/opt-in; no marketing or rejected local A2P substitution. Resolve the
consent/confirmation prerequisites and accurate owner eligibility first. Verify backup, code/SQL,
all callback routing and spend/usage caps; no live test is authorized by this package.

Then use one owner-controlled mobile, one owned synthetic/test contact with genuine documented
consent and a real owner-requested service context. Review fixed body and exact sender/recipient,
confirm one message, verify carrier-delivered evidence, reply attribution/conversation visibility,
and denial to another authorized test tenant. Test STOP, blocked resend and START non-release.
Do not clear suppression automatically to keep testing. No promotions or old campaigns.
118 previously scheduled personal SMS runs must stay inactive/unexecuted: activation cannot
implicitly resume them. Uncertain submissions require provider reconciliation, never blind retry.

## G. Rollback

Disable ONLY owner toll-free/service recovery flags AND set its exact assignment messaging_enabled=false; retain every consent, suppression, callback,
audit and dispatch record. Revert code to an approved safe head, leaving additive schema in place.
The generic-claim DB rejection remains effective even with older application code. Do not drop columns/indexes/overloads or restore old claim code once HH consent exists. Do not revert SMS
permission hardening. Keep 760 resources, global outbound/email/voicemail, billing, hello and all
contact overrides unchanged. Any future provider callback edits require approved prior-value
rollback recorded BEFORE changes; no such edits occurred here.
