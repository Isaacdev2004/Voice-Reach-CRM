# 833 Customer Care SMS recovery

This draft implements the inbound slice. The dedicated inbound and delivery endpoints
default to HTTP 503. An explicit webhook flag, exact Twilio account SID, HTTPS callback
base, and matching active owner assignment and encrypted account credential are required.
The existing managed receipt and delivery RPCs record validated events and apply tenant
isolation, replay protection, STOP suppression, and audit history. This release adds no
provider send call. The general SMS path blocks this number even if an assignment exists.

## Remaining evidence

The verified Customer Care approval in the prior recovery record applies to
+1 (833) 997-7884. Before configuring callbacks, inspect the authorized Twilio Console
for the owning Account SID, Phone Number SID, effective Messaging Service and sender
membership, effective inbound and status POST URLs, Advanced Opt-Out keywords and
responses, and any toll-free network-level opt-out rules. Verify the exact consent and
confirmation terms in the approval record and the account's current per-segment pricing
including provider replies and carrier fees. Do not paste credentials into the PR.

The separate 760 A2P marketing campaign and case #30658834 are outside this release.
A Customer Care send path still requires an approved consent and confirmation flow,
server-rendered service templates, fresh rate and opening spend evidence, atomic
spending and deduplication, and default-off send authorization. PR #87's founder
acceptance is separate. Use its scoped components only after review against current main.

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
