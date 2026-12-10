# Final disabled release and revised permanent founder approval package

10 December 2026. This supersedes the earlier smaller founder allowances. No Production SQL,
entitlement, billing, provider, flag or live-message changes are authorized/performed.

## Approved-in-principle founder policy — not installed

Personal immutable Production Clerk ID: user_3K3RSKGuUrGj35waMWovWke7S9K only. No inheritance to
hello, Team roles, email domains or other subscribers. Exact server-authenticated ID is mandatory;
verified primary email is a secondary grant-time identity check, never the authority by itself.

Contract: [founder-policy.PROPOSED.json](founder-policy.PROPOSED.json)
SHA-256 ed425c933d37b0569c3efe0fad925c76a01252e12e376e3929b822e07891f603.

- Permanent, revocable access to all existing premium and AI product functionality; no trial expiry,
  no requirement to buy a recurring Stripe subscription from MyARI. Ordinary trial/canceled access
  gates must use effective founder access rather than overwrite raw Stripe billing truth.
- Display Founder — permanent access; preserve actual Stripe state separately in billing details.
  No subscription creation, cancellation, payment, refund, invoice change or billing mutation.
- SMS 2,000 segments/month,200/day; email 10,000 recipients/month,500/day; ringless voicemail
  200 drops/month,40/day. No automatic overages or implicit provider activation.
- Highest EXISTING configured AI tier is Pro. Twice all its standard monthly allowances:
  1,200 requests;700 message drafts;30 campaign drafts;500 tasks;200 calendar events;30 documents;
  10,800 transcription seconds;2,400 Sapphire seconds;80 workflows. No new tier or provider purchase.
- Proposed paid-provider cap $50/month takes precedence over EVERY numerical allowance. Count
  used plus reserved/uncertain activity; include verified attributable carrier/provider fees and
  allocated existing fixed costs. Unknown rates/costs or unavailable meter mean deny new paid work.
  A numerical allowance is never spending authorization or a guarantee that the $50 funds it.
- Show used,reserved,uncertain,remaining,reset dates and cost/quantity limits clearly. In-app warnings
  once per cap/period/policy at75% and90%, including budget $37.50/$45; no automatic email/SMS alerts.
- Runtime-adjustable, versioned server-side limits using existing restricted audit/admin infrastructure,
  NOT browser-editable Settings billing/team fields. Proposed policy events are pinned to the fixed
  founder ID, schema-validated, append-only and written through an authenticated private owner/operator
  path with compare-and-swap and audit. Grant identity cannot be edited through allowance controls.
  Read fresh policy at reservation, reserve budgets atomically, retain historical usage and evidence.
- Runtime reader/admin controls, permanent effective-entitlement integration and all-channel reliable
  cost reservations are NOT yet implemented by PR87. JSON is a review contract, not working config.
  No founder grant SQL is offered as executable until that targeted integration/tests and the current
  Stripe verification below pass. Reuse existing AI usage/dispatch/audit systems; no competing billing.

These revised quantities are already approved in principle; no repeat policy approval is needed.
Production activation of a tested exact grant remains separately unauthorized. Security, consent,
STOP/DNC, quiet hours, carrier approvals, tenant isolation and provider availability always apply.
hello remains untouched; no contact allowance or plan-wide limits are changed.

## Simplest current Stripe verification — exact Work request

Use the ALREADY authenticated Stripe Dashboard, correct MyARI account, LIVE mode. Open Customers,
search the personal account Kikzenyc@gmail.com or mapped customer cus_VU0xjnvCvvXos6. Read only:
1. Checked-at timestamp,live/test mode,Stripe account identity and customer ID.
2. Customer metadata.ownerId; confirm user_3K3RSKGuUrGj35waMWovWke7S9K. No ownership edits.
3. ALL subscriptions: ID,status,CRM/AI product and price IDs/names,quantity,trial start/end,
   current billing-period start/end,cancel_at_period_end and scheduled/actual cancellation date.
4. Next invoice date/amount/currency and latest invoice status; identify any duplicate ACTIVE
   subscriptions. No card/bank/tax/address information or credentials are needed.
5. If there is no active subscription, report that explicitly; do not infer it from a canceled
   historical row. Return a sanitized field summary or screenshots showing these fields only.
Do NOT click create,resume,cancel,update,pay,refund or change metadata. No API key is needed in chat.

Existing readSubscriptionStatus(owner) and aiEntitlement(owner) can instead run read-only in an
already authorized secure Production execution context. Runtime here lacks Stripe credentials;
no authenticated Stripe account tool is connected. Latest app record Growth/canceled is NOT
current Stripe verification. An existing paid subscription must not be silently canceled by the
founder grant; any charge-prevention billing action requires its own exact approval after this read.

## Reconciled code and current Production

Production/main: ac3a386f7ead319c7ac6953810e4d75c15a4daad, READY deployment
 dpl_3RhEBic4PMBkYpKWCyfQrAndzWNA (Campaign Studio release).
PR87 has been merged WITH this main in its own branch, not into main. Current Campaign Studio,
branding/modal changes and imagery are preserved; Campaign Detail source hash matches main:
0afc981c91cd8b6097ef1f371f5306808505cb4c5fa2ffc596c39b58e4877597.
No Production deployment, Campaign Studio #84 modification or cosmetic work performed.
Final reconciled head/CI receipts are recorded in the PR and release receipt; do not substitute
old d193fef CI for the new head. Required repository reviews/protections remain mandatory.

## Exact disabled infrastructure SQL (NOT APPROVED/APPLIED)

Authoritative files and SHA-256, execute in this order only after explicit package/recovery approval:
1. [owner_tollfree_compatibility.sql](proposed/owner_tollfree_compatibility.sql)
   a0385d14906d7853ef6352d7541656cc89fb49352868f8b30c981fbc8e88dd05
2. [owner_sms_purpose_claim.sql](proposed/owner_sms_purpose_claim.sql)
   9844f39f4780b2f54a175b05a50c2709f6f5c20e2ca76733c5594d89aef8aab2

No changes from the previously rehearsed SQL. HH has its own fields/consent reference, never BN/QE.
Existing A2P defaults/checks retained. One purpose-aware overload and restricted wrapper; generic
legacy calls cannot authorize toll-free even on application rollback. Consent permissions unchanged.
No consent promotion,usage reset,contact/campaign edits or credentials. Existing four deployed SMS
infrastructure migrations must NOT be rerun. Do not run a blind database push.

## Required release/recovery gates — stop before SQL if any fails

- Exact source checksum/schema/constraint/ACL baseline; current six-arg claim body MD5
  105683c32dd678968c670d329e39b526 before the compatibility migration. Check partial installs.
- Fresh Production recoverable backup metadata and documented recovery procedure; December9
  screenshot alone is not current evidence. Work/Isaac: Supabase project qlochlyyimulyzzrzyac,
  Database > Backups: latest successful backup timestamp/status,retention,available recovery method;
  do NOT press Restore. Capture pre-change schema/ACL baseline securely; no credentials in chat.
- Hosted staging regression/security tests and final reconciled-head CI, required repository reviews,
  effective disabled environment configuration and preservation receipts must pass first.
- Deploy SQL BEFORE code because code selects the new columns. Each SQL file is transactional.
- Preserve current global ALLOW_LIVE_OUTBOUND and unrelated email/voicemail behavior. Never roll back
  all of Production to the old branch or restore insecure consent-history permissions.

Exact DISABLED release flags, review only:
OWNER_TOLLFREE_RECOVERY_ENABLED=false
OWNER_SMS_SERVICE_ENABLED=false
MANAGED_MESSAGING_SETUP_ENABLED=false
MANAGED_SMS_REGISTRATION_ENABLED=false
MANAGED_SMS_PILOT_ENABLED=false
MANAGED_SMS_WEBHOOKS_ENABLED=false

No other flag,Stripe,credential,Twilio,APP_BASE_URL or sender changes included. No synthetic mode in
Production. Disabled infrastructure can proceed independently of founder activation/carrier clarity
ONCE the SQL/recovery/repository/hosted gates and explicit approval pass. Nothing applies automatically.

## Toll-free evidence and remaining activation requirements

Accepted Work facts: +18339977884, HH778d7e5e2b869c6212035c6ac543808c Approved,Customer Care.
760 CMcb29f926cf89ed9bf83f2c95df4a3cdd remains in review and is not modified/reused/resubmitted.
Still required from existing Work Console/API session, no repeat historical audit or credentials:
actual AC/PN,current HH legal identity/website/use-case summary/samples/opt-in evidence,PN ownership/
SMS capability,existing MG membership if any,and effective PN/MG/TwiML App callbacks/STOP/HELP/START.
The implemented verifier uses official API TWILIO_APPROVED and rejects identity/purpose mismatch.
Approval for MyARI software support is not permission for a different real-estate business/use case.

Existing managed transport/consent/dispatch is reused; direct From is possible with verified PN and
no MG, or actual verified existing MG. Never invent PN/QE or borrow the 760 campaign's approval.
Owner-only assignment and encrypted credential binding are currently absent in Production.
Future binding requires exact verified account/number/business,kind=toll_free,purpose=service,
HH above,BN/QE null,messaging_enabled=false. No placeholder binding is executable here.

Pending IMPLEMENTATION: verified public enrollment,real recurring opt-in confirmation transport,
permanent founder effective access and reliable all-channel spending cap. Synthetic results cannot
satisfy live consent/confirmation evidence. These do not block a safely disabled infrastructure release.
External Twilio clarification: supported ownership-verification/review/immediate-confirmation order
for recurring web opt-ins; delayed JOIN is NOT assumed compliant. The separate760 review need not
block an independently valid HH Customer Care route. No artificial service classification for marketing.

Proposed callbacks only, not approved provider edits:
https://www.myari.io/api/webhooks/twilio/sms
https://www.myari.io/api/messaging/isv/delivery
Actual existing precedence/other consumers must be established before any exact diff. Managed/legacy
routing is globally switched; mapping and regression for all affected numbers are prerequisites.
Recovery requires verified delivery evidence/canonical HTTPS base URL. Current preparation requires
MANAGED_SMS_PILOT_ENABLED as well; this package does NOT authorize flipping it or global outbound.

## Controlled acceptance and rollback — separate later authorization

After actual provider scope/identity,consent timing,founder budget/readiness and technical gates pass,
request explicit approval for one reviewed fixed Customer Care body to one owner-controlled mobile
with genuine documented sender-specific service permission and owned inquiry/transaction context.
No marketing,campaign activation,old118-run resumption or automatic retries. Require carrier-delivered
callback,reply/contact/conversation association,owner-only visibility,STOP then blocked resend,
and START preserving suppression/scopes. No test before recipient/body/spend approval.

Rollback disabled release: keep all six flags false; revert only to an approved main-compatible code
head,retain additive schema and all evidence. Later live rollback: also disable exact owner assignment
messaging_enabled; generic claims must still reject HH. No dropping HH consent fields/functions or
restoring old vulnerabilities. Provider callbacks change/rollback only under exact separately approved
prior-value diff. Preserve global outbound,email/voicemail,hello,all allowances and760 review.

## hello read-only preservation receipt (no private contents or mutations)

Current snapshot:10448 contacts,8 campaigns,6 enrollments,11 sequence steps,6 sequence runs,1 server
editor draft,1 version; contact sequence_active non-null count0 (baseline, not a change).
Existing override owner=user_3LbCsPoH76YvWJhXwzhHPzltnoR,contacts_limit30000,enabledtrue.
Pipeline customization project flagtrue; existing Growth pilot explicitly includes hello. Global Growth
and override flags remain configured but sensitive values not decrypted. Core ownership/feature code
for hello unchanged. This is records/configuration verification, not impersonation or signed-in UI
acceptance. Preserve all original data and grants; never replace hello's plan/allowance with founder policy.

## Exact remaining approvals

Revised founder numbers are approved in principle, NOT Production activation or expense authorization.
No repeat approval of those numbers requested. Remaining execution approvals are:
A. Exact tested permanent founder/runtime-policy/budget grant AFTER current Stripe verification;
   not executable yet. No fake Stripe status or recurring subscription required.
B. The two exact SQL files plus reconciled disabled code/config AFTER fresh recovery/hosted/review/CI
   gates. No approval to apply is assumed; no sender,credential,founder grant or sending included.
C. Exact verified owner binding/provider callback/flag diff and one-message controlled acceptance
   AFTER implementation/provider/consent/cost gates. Not currently executable; no guessed identifiers.
