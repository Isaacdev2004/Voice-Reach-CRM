# Owner real estate SMS compliance repair

## Live audit — December 2, 2026

- Vercel-connected GET confirmed /sms-consent, /privacy and /terms return HTTP 200 with x-clerk-auth-status=signed-out. No authenticated customer content was fetched.
- /sms-consent/kikrealty returns HTTP 404 in current Production. It is a proposed route, not a verified live consent flow.
- Existing generic consent form toggles React acknowledgement only, with no server POST or durable evidence. It requires its single checkbox, mixes appointments/listings/follow-ups, and references the platform and assigned agent. It must not be used as proof of this new program's functioning opt-in.
- Existing platform legal pages assert “d/b/a ARI”, which has not been verified. This PR corrects the shared operator label, not any other subscriber registration, data or consent state.
- KikRealty homepage/contact are publicly readable and identify Kikzeny Cartagena, LPT imagery/license context and real estate services. They publish Kikzenyc@gmail.com and (215) 359-6910. The inspected pages do NOT display KIKZENY CARTAGENA LLC. Their privacy link could not be independently fetched through the research tool. Do not assume the form there records SMS consent.
- Florida Division of Corporations identifies KIKZENY CARTAGENA LLC as ACTIVE, document L22000282211, with Kikzeny Cartagena as authorized person. This verifies the entity, not an unverified DBA, brokerage authorization or a Twilio approval. No EIN or residential address is published by this repair.

## Implementation and boundaries

Dedicated public paths: /sms-consent/kikrealty, /sms-consent/kikrealty/privacy, /sms-consent/kikrealty/terms. They clearly identify the LLC as this real estate program's sender and MyARI as technology provider. Business contact details are copied from the actual KikRealty contact page; the support phone is NOT a reassignment of +17602497947.

Reuse existing LegalPageShell, design tokens, audit_logs storage and final outbound authorization. No new schema/migration, duplicate registration center or Twilio resource is introduced. Existing subscriber-brand registry and forms remain unchanged. New API owner binding is server-controlled to founder user_3K3RSKGuUrGj35waMWovWke7S9K; callers cannot select an owner or sender.

Service and marketing checkboxes are independent, optional, unchecked, and separate from policy links. Both can remain unchecked and be saved as declined preferences. The phone field is required only to identify whose SMS preferences are being saved; it does not restrict unrelated account creation or purchasing. Saving never sends a message, creates a contact, grants a paid entitlement or enrolls a campaign.

POST persists a private audit receipt with fixed owner/program, normalized phone, selected scopes, exact disclosure text/version, source URL, database timestamp and digest. Receipt UUID is the existing audit primary key for atomic same-payload retry; mismatched reuse is denied. Same-origin JSON, strict schema, honeypot, 2KB streaming cap and best-effort per-phone throttling apply. The latter is not an atomic distributed rate limiter; configure an appropriate Vercel route rate limit before public collection. No raw requests, phone numbers or DB traces are logged. Network/save failure preserves the form and never claims Saved.

Anonymous forms do not verify control of a phone number. Receipts explicitly say phoneControlVerified=false/sendingAuthorized=false. An owner-authenticated, same-origin review endpoint records actual written or recorded-call evidence; other subscribers/staff cannot approve it. Do not record verification without real evidence. There is no fake OTP or paid verification call.

Founder-only transport authorization requires reviewed sender-scoped evidence, in addition to existing contact consent, STOP/DNC, shared reply hold, provider and live-outbound controls. Current campaign/manual SMS is conservatively treated as marketing; service-only consent cannot authorize unclassified marketing. A separately reviewed server-classified transactional path can be added later if needed. This is intentionally stricter, not a new send enablement. Latest declined preferences override older reviewed submissions. No legacy Yes/CSV value is promoted to sender-specific permission.

New consent routes exclude MyARI marketing scripts/page views, enforce a route-scoped CSP blocking advertising origins, and force a full page navigation before rendering phone inputs if trackers loaded during a previous SPA visit. Other routes retain existing tracking behavior. No claim of blanket platform privacy remediation is made.

## Publication and registration gates

This PR is a review artifact; no Production deployment or form submissions were performed. All three candidate URLs need post-deploy signed-out checks and durable synthetic receipt verification before any Twilio submission. Policy wording must be reviewed for actual operating practices and applicable requirements before publication. User approval for a compliance-sensitive Production release remains required.

Ask Posting Agent to add this precise identity/discovery text to the real estate site's footer/contact page once the hosted links are live:
“Real estate SMS communications are sent by KIKZENY CARTAGENA LLC. SMS preferences and disclosures: https://www.myari.io/sms-consent/kikrealty. MyARI provides CRM technology.”
Do not add “d/b/a KikRealty” or “d/b/a MyARI” without a verified filing. Do not change brokerage disclosures without the responsible brokerage's authorization.

The existing Brand is a candidate for reuse because this is now messaging by the same legal business, not unrelated subscribers. Actual Brand SID/status/account/customer-profile/registered website must be verified by the authorized Twilio operator; no provider API access exists in this execution. If its business website is myari.io, it represents the CRM rather than this real estate program: request Twilio's supported correction to kikrealty.com with the explicit public LLC link. Do not edit/delete an approved Brand or associated campaigns blindly; editing FAILED campaigns and Brand-associated changes have different constraints and may depend on Console/API availability. Preserve the rejected campaign for audit until Twilio advises; no new Brand/campaign, fee, resubmission or sending is authorized.

## Rollback

No database rollback is needed. Revert only this application PR to remove new public collection/review routes; preserve recorded audit receipts and restrictive permissions. Keep founder SMS disabled if this stricter consent gate is rolled back until an approved equivalent is present. Do not erase opt-outs, consent evidence, subscriber records or Twilio resources. No permission broadening, billing change or provider activation belongs to this repair.

## Primary sources

- https://www.kikrealty.com/
- https://www.kikrealty.com/contact
- https://search.sunbiz.org/Inquiry/CorporationSearch/SearchResultDetail?aggregateId=flal-l22000282211-0eb9faa7-87d4-47b4-814f-e402c5c96633&directionType=ForwardList&inquirytype=EntityName&listNameOrder=KIKUSTEAKHOUSE+L110000629520&searchNameOrder=KIKZENYCARTAGENA+L220002822111&searchTerm=KIK+TIRE+CENTER%2C+LLC
- https://www.twilio.com/docs/api/errors/30907
- https://www.twilio.com/docs/api/errors/30926
- https://www.twilio.com/docs/messaging/compliance/a2p-10dlc/collect-business-info
- https://www.twilio.com/docs/messaging/compliance/a2p-10dlc/troubleshooting-a2p-brands/troubleshooting-and-rectifying-a2p-campaigns

## Verification notes

Read-only Production catalog check confirms audit_logs has RLS enabled, no PUBLIC/client-style anon/authenticated read/write access, and service_role SELECT/INSERT access. No Production receipt was created. Server environment guard additionally rejects owner-consent storage unless Production targets qlochlyyimulyzzrzyac or a nonproduction runner targets the isolated staging project jojgdfpmaxvbhobjrsbm. Thus a Preview inheriting Production credentials cannot collect consent into Production through these new endpoints.

The owner review API is an authorized operator interface, not a claim that phone ownership was automatically verified. Its evidence reference must point to actual recorded-call or written confirmation. No confirmation text or other provider verification request is sent. Dashboard contact consent records remain unchanged, and the existing contact eligibility check is still required after sender-specific authorization.
