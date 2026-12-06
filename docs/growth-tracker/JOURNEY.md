# Premium Growth Journey refinement

Builds on merged PR #73 and the separately reviewed PR #74 permissions/pilot repair. No replacement ledger, duplicate transaction store or extra database migration.

## Implemented

- Compact local architectural hero using approved Campaigns photography; existing Dashboard snapshot stays compact.
- Guided first-goal invitation, skip/revisit and goal modal with annual income/closing goals, optional average value, negotiated rate, brokerage share, expenses and preferred reporting period.
- Live planning uses the existing integer-cent commission engine. Rates start blank, zero/negative payouts do not produce fabricated closing targets. Assumptions save with the existing goal record/version and restore across sessions. Skip stores only an owner/year-scoped presentation preference, never financial data.
- Annual progress ring, actual earned vs annual goal, remaining amount and estimated additional closings, recognized 25/50/75/100% milestones. Closing estimates disclose whether they use saved assumptions or the actual recorded annual average.
- Selected-period pace is an explicitly even-allocation planning estimate, not guaranteed income or an assertion about seasonal production. Contact-filtered views do not present contact-only pace as workspace pace.
- Monthly actual gross/net chart with useful empty state; expected pending/potential/weighted amounts by expected closing month remain separate from earned and received income.
- Bounded upcoming closing timeline, in-app overdue-date review prompts, actual last-seven-day closing summary, highest recorded month and previous matching recorded period comparisons. No fabricated baseline when historical records are absent, no messages/jobs/notifications are enabled.
- Prominent Record Transaction, optional advanced reference (stable auto-reference if left blank), progressive disclosure for task linking, expenses and adjustments. Existing contact selection, explicit closing/payment confirmation, retries and duplicate checks remain.
- Existing Contacts/Pipeline commission links explicitly open the same ledger editor for the selected contact. New flag-gated Goals & Performance sidebar entry. No AI purchase needed for core tools or deterministic insights. Authorized AI only prepares a prompt with actual recorded facts for review.

## Persistence and compatibility

Optional `planning` is an additive field in the existing goal JSON payload. Existing goals remain valid; existing financial rows, IDs and monetary rules are unchanged. Receipts and versions capture assumptions together with goal edits. Timeline responses include at most eight additional owned records for direct review, alongside 20 paginated records; no full contact snapshot is loaded into the browser.

Rollback must first disable Growth and retain all financial/history rows. An application older than this refinement uses strict goal parsing and may reject the new optional planning payload; keep Growth off until a compatible forward fix is deployed. Do not strip user planning fields or delete history to make an old build accept it.

## Evidence and release gates

29 deterministic planning/journey assertions plus the existing model/API/database/release-package/Preview-guard tests. Actual React/HTTP browser fixture adds guide skip/revisit, assumption calculations and persistence, preferred-period restoration, contact-initiated editor, responsive photography and save retry. Screenshots contain labeled synthetic records. Hosted acceptance must not be represented as passed merely because component fixtures pass.

The broad Development-only editor switch is configured on the isolated QA project. It requires VERCEL_ENV=preview, staging Supabase and test Clerk bindings. Production remains disabled; activation requires the exact approved SQL package, current backup/PITR, final-head CI/reviews, authenticated subscriber acceptance and explicit release approval. Production internal pilots are exact-ID controls separate from ordinary active/trialing subscribers. No Stripe change or AI entitlement grant is part of this work.

Previous-period comparisons now use actual ledger history; this is not a configurable brokerage cap ledger. Brokerage cap accounting remains a separately identified gap.
