# 833 Customer Care SMS recovery

Contact Detail supports both directions, unread replies, approved service templates,
and explicit review and confirmation. The review expires after five minutes and binds
the owner, contact, sender, destination, record version and rendered body. Only a
bound appointment, existing 833 inquiry, or recorded transaction can produce a message.

The dedicated webhooks default off. They require the exact Twilio account, HTTPS
callback base, isolated database binding, and matching active owner assignment and
encrypted account credential. The send path independently defaults off. Its SQL
reservation checks the latest verified 833 consent, existing withdrawal and suppression,
owner/contact/destination, current assignment, and verified monthly spending policy.
The STOP lock is shared with inbound ingestion. An already-authorized in-flight message
cannot be recalled. Failed and ambiguous attempts retain their reservation. The general
SMS path blocks 833. Production-bound transport cannot run in Preview.

The schema proposal installs tables and permissions only. No sender, budget, consent,
rate, or verification rows are seeded. The pricing policy is a conservative outbound
reservation based on verified account-specific segment cost and opening exposure.
Carrier-charged inbound or automated opt-out replies occur outside the app dispatcher.
Include those charges in the reviewed opening allocation and maintain a separate provider
limit or monitored reserve. The app's outbound cap alone cannot cap incoming traffic.

## Remaining evidence

The verified Customer Care approval in the prior recovery record applies to
+1 (833) 997-7884. Before configuring callbacks, inspect the authorized Twilio Console
for the owning Account SID, Phone Number SID, effective Messaging Service and sender
membership, effective inbound and status POST URLs, Advanced Opt-Out keywords and
responses, and any toll-free network-level opt-out rules. Verify the exact consent and
confirmation terms in the approval record and the account's current per-segment pricing
including provider replies and carrier fees. Do not paste credentials into the PR.

The separate 760 A2P marketing campaign and case #30658834 are outside this release.
Before Production approval, reconcile the exact schema, independently verify the 833
routing, opt-in and confirmation flow and signer, and establish an account-specific
all-fee ceiling and opening allocation. The verified consent source is service-role
only. A public preference receipt, trial entitlement, or ordinary CRM consent does
not populate it. PR #87 founder acceptance is separate.

## Candidate bounded live test

Once the outbound implementation and hosted isolated acceptance pass, authorize one
833 sender, one controlled consenting recipient, and one fixed service template, such
as an appointment confirmation for an actual requested appointment. Confirm the exact
body, encoding and billable segment count. Quote the account-specific ceiling for the
one outbound message, one inbound reply, the STOP inbound event, and any provider
acknowledgment. Cost is currently unverified.

Observe the provider Message SID and signed delivery receipt. An accepted submission
does not establish delivery. The test recipient replies once and then texts STOP.
Verify both events in the owner workspace, and verify later eligibility is blocked
through a read-only check. Do not attempt another send after STOP. Keep suppression
and audit records. In an incident, turn off the dedicated outbound control first.
Disable the dedicated webhook control separately if routing is unsafe, and reconcile
provider-side opt-outs and callback processing before restoring it.
