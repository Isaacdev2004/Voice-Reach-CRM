# Final disabled release and revised permanent founder approval package

10 December 2026. This supersedes the earlier smaller founder allowances. No Production SQL,
entitlement, billing, provider, flag or live-message changes are authorized/performed.

## Revised two-account internal policy — staging implemented, Production NOT authorized

This section supersedes all earlier founder-only quantities and excludes ordinary subscribers.
Personal founder: `user_3K3RSKGuUrGj35waMWovWke7S9K`.
Separate hello tenant: `user_3LbCsPoH76YvWJhXwzhHPzltnoR`.
No email matching, domain wildcard, inherited membership or shared data access is used.

Both: permanent complimentary premium/Pro AI product access, no trial expiration or Stripe
subscription requirement. Each has 10,000 SMS segments, email recipients, voicemail drops and AI
interactions per UTC day. Monthly numerical quotas are removed. Personal $50 monthly budget;
**proposed hello $50 monthly budget requires approval**. Neither budget authorizes expenditure.
Existing Stripe records, subscription states, historical counters and all contact limits are preserved.

Contract: [founder-policy.PROPOSED.json](founder-policy.PROPOSED.json), SHA-256
`70f5c18130a082878e7846508e9bb651c507c3d41db65fdb51d140093081d697`.

Implemented: exact-ID server policy reader, separate effective access from raw billing, strict
founder-only version-checked allowance editor at `/dashboard/settings/internal-access`, in-app
75/90% warnings and used/held/opening/remaining displays. Grant identities cannot be edited.
Changes append protected audit events and invalidate all spending approvals. hello cannot change
its own allowances or read personal policies; the founder can view/update only the two policy records,
which confers no access to the other tenant's contacts, financial records or campaigns.
No automatic Stripe trial/subscription creation for enabled internal grants. Core product access is
permanent; actual chargeable AI generation/messages remain blocked, not free provider usage.

The shared budget engine serializes reservations per owner, checks the money cap before daily
quantity, requires verified expiring all-in prices and current historical opening allocations, and
retains uncertain outcomes. No real rates or opening balances are assumed. No transport activation
switch bypasses the current fail-closed paid activity boundary. Integration of real transport with
verified rate/budget reservations remains a later implementation/activation gate; this package is
NOT a claim that live spending enforcement has been accepted or enabled.

No new tables or second billing system: four service-role-only RPCs, a narrow partial lookup index
and an append-only trigger limited to internal policy/usage rows in existing `audit_logs`.
Staging migration `20261210215325_internal_account_entitlements_staging` is installed.
Hosted service-role validation PASS; all synthetic policy/rate/usage rows were rolled back (zero remain).
Both internal accounts remain unchanged in Production, where these functions are absent.
38 local database checks and 24 API/authorization checks pass. Synthetic authenticated identities
are NOT represented as signed-in hosted Clerk browser acceptance. Existing Development Clerk IDs
cannot be substituted for these exact Production identities. Hosted SQL is verified separately.

### Exact proposed Production entitlement files — NOT executed

1. [internal_account_entitlements.sql](proposed/internal_account_entitlements.sql), SHA-256
   `15a4a82d7a5f22870e53e16dddba61e3dc31d60ae9649a2c20335a471daf7b16`.
   Adds only functions/index/narrow history trigger; no grants, rates or policy rows seeded.
2. After separate grant approval: [internal_account_grants.PRODUCTION-APPROVAL-ONLY.sql](proposed/internal_account_grants.PRODUCTION-APPROVAL-ONLY.sql), SHA-256
   `014d2e17f03813588a7bc5faa41f25bd282fd25d0eaa6b3674f7e5eb3219fe9f`.
   Two exact-ID policy events, daily10,000, no expiry/monthly quantity, budgets $50 each,
   spendingApproved=false. Transaction aborts on existing/nonzero policy version. hello budget is proposed.

Disabled infrastructure order: existing two HH SQL files below, then internal_account_entitlements.sql,
then reconciled code with `INTERNAL_ACCOUNT_ACCESS_ENABLED=false` and
`INTERNAL_ACCOUNT_SYNTHETIC_ENABLED=false`. Do NOT execute the grants file for an infrastructure-only
release. After separate identity/current Stripe/recovery/CI/repository approval, exact grants can precede
`INTERNAL_ACCOUNT_ACCESS_ENABLED=true`; this enables permanent product access ONLY. All existing managed,
service and toll-free flags remain false, and all chargeable internal provider execution stays blocked.
No ALLOW_LIVE_OUTBOUND change, no new credential/rate installation, no provider calls or billing changes.

Rollback: disable the new access/synthetic flags and use the last approved main-compatible code;
retain additive schema and immutable history. For grant revocation append a version-checked disabled
policy after reading its current version; never delete/reset usage or grant rows. Do not roll back
consent security, resume campaigns, remove suppressions or change existing sender resources.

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
and reliable real-provider integration with the all-channel spending cap. Permanent internal product
access and synthetic reservation enforcement are staging implemented as detailed above. Synthetic results cannot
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

## Exact remaining approvals and external gates

A. Separate approval of hello's proposed $50/month cap and the exact two-ID Production grant file.
   Revised daily10,000/no monthly quantity policy is already approved in principle. No repeat request.
B. Exact three-file disabled schema release and reconciled code/config after fresh recovery,
   hosted compatibility, final-head CI and mandatory repository reviews. Grant SQL is separate.
C. Real provider/budget integration, verified all-in rates and opening usage/cost allocation, exact
   verified AC/PN/business binding and callback diff, consent timing resolution, and one-message test
   approval before paid activity. Missing provider identifiers are not fabricated.

No execution approval is assumed for any Production SQL, entitlement, provider or expense changes.
The 760 review and PR87 consent/service work remain independent and preserved. No PR86 reopen.
