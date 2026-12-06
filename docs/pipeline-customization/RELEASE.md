# Customizable Pipeline — isolated review

Core Contacts List/Pipeline remains independent and deployed. This increment is off by default (`PIPELINE_CUSTOMIZATION_ENABLED=false`). No contact quota, billing, provider, messaging or Production change is part of this PR.

## Reuse and dependencies

Reuses Contacts and the existing Cold/Active/Past lifecycle, existing Settings compare-and-swap persistence, Brand Kit palette/contrast infrastructure and Growth integer commission engine. Stacked on Growth PR74/76 and Brand Kit PR75; reconcile these dependencies before merging. No AI purchase or AI permission is needed for the core Pipeline. Existing authenticated Contacts access is preserved.

## Implemented

- Tenant-scoped stages: create, rename, color, reorder, archive. Three immutable system mappings retained; custom stages can map to any existing lifecycle.
- Removing a custom stage never deletes/updates contacts. Its placements fall back to the matching lifecycle. Legacy type edits also invalidate stale custom placement safely.
- Atomic, idempotent stage movement, expected type/position version, audit receipt. No enrollment, sending or financial creation. Keyboard/mobile select and drag/drop; optimistic card placement rolls back on rejection.
- Divide By: relationship (actual Buyer/Seller/Rental/Commercial data), category, source, tags or none. Overlapping tag counts are explained; case/whitespace variants yield one card per group.
- Saved group collapse state and five group summaries per page; lazy visible columns; at most 50 requested cards (25 default); stable page ordering. Advanced board does not mount the legacy full-snapshot parent feed.
- Saved views reuse server Settings and CAS across sessions. Compact/expanded cards, supported fields, column/group collapse. Reset presentation preserves contacts/custom stages. Existing Brand Kit is the authoritative workspace branding editor.
- Potential/pending/earned/received net commissions use actual owned Growth ledger records and the same validated calculator. Received overlaps earned, never summed as a fifth income category. Closed stage movement does not confirm income/payment. Card financial DTO limited to requested IDs (max50); summary totals are bounded separately.
- Contact details/notes/tasks and commission record links reuse existing workspaces. The existing authorization-aware Growth link is reused; an extraneous query brace is corrected so Record Transaction opens correctly. Unapproved SMS and unsupported priority/agent/appointment/campaign fields are not presented as operational.

## Evidence

- `test:pipeline-customization`: 17 route/model assertions and 32 exact PostgreSQL-WASM migration/owner/permissions/read assertions, including 30,000 isolated synthetic contacts, stable 25-card pages, no cross-owner reads and duplicate tag variants.
- `test:pipeline-customization-browser`: actual React, API handlers and isolated PostgreSQL with synthetic Clerk. 12 browser assertions cover saved views/reload, grouping, native drag-and-drop plus keyboard/mobile movement, failed writes, modal Escape, default/custom contrast, desktop/tablet/mobile overflow and private-record absence.
- Screenshots in `screenshots/` are actual implemented components with synthetic test data. Palette screenshots pass illustrative Emerald Luxury, Modern Navy and Rose & Champagne colors through the real Brand Kit theme generator; they are not claims of hosted account preference acceptance. Pale custom colors and default primary-button contrast have browser regression coverage. They are not hosted authenticated subscriber acceptance.
- Full unit suite, security and regression checks executed; final commit CI/build status remains authoritative. Earlier parallel local builds hit memory/disk limits; the subsequent isolated build completed successfully with local disk caching disabled and the original build configuration restored. Final-head hosted CI remains required.
- Local 30k count/read fixture took approximately 2.1–3.3 seconds under PGlite on the shared runner. This is DATABASE work, not hosted HTTP/browser latency. Hosted concurrent 30k acceptance remains required. Text search scans the owned filtered set; consider evidence-led indexing only after hosted measurement.

## Migrations and permissions

Order: `20261205233246_customizable_contact_pipeline.sql`, then `20261205235627_pipeline_group_identity.sql`. First migration applied to staging only; additive follow-up preserves the applied migration and deduplicates normalized group identities. Both applied only to project `jojgdfpmaxvbhobjrsbm`. No Production migration.

New stage/position/receipt tables have RLS and no public/anon/authenticated table access or function execution. Service role gets stages/positions SELECT/INSERT/UPDATE, receipts SELECT/INSERT. No DELETE/TRUNCATE. Every server RPC binds the authenticated owner; all contact, consent and financial reads constrain owner. All mutations require same origin; stale requests fail409. The transport has no provider methods.

Review SHA256SUMS before approval. Preconditions: existing Contacts/consent/audit tables, service role and existing Settings CAS function. Growth financial read is optional and fails unavailable when its ledger is absent. Do not apply just because the core Pipeline is live.

## Hosted acceptance / release gates

Use the existing isolated QA project only, Development Clerk/staging Supabase and its build-time isolation guard. No Production credentials. Sign in as an authorized Development subscriber; create stages, move a synthetic contact, save a view, reload/re-login and verify another account cannot retrieve it. Test rapid/concurrent moves, stale versions, expired sessions and 30k hosted latency separately. Real subscriber/trial/paid acceptance is not claimed by synthetic tests.

Outstanding refinements: richer existing-task/appointment/campaign card metadata, assigned-agent/priority support if the actual schema supports it, new view deletion, detailed transaction-value totals, finer filtering controls and multi-palette hosted visual acceptance. They do not block the already-live core Pipeline. Do not label this full advanced specification Production-ready yet.

Before Production: final-head CI/security/review, authenticated acceptance, current recoverable backup, explicit migration approval and flag rollout approval. Do not bypass branch protection.

## Rollback

Disable `PIPELINE_CUSTOMIZATION_ENABLED` and redeploy the last compatible release. The original Pipeline displays existing lifecycle values; preserve all new tables, receipts, Settings preferences and audits. No contact restoration/deletion is required. Do not drop history tables or reverse legitimate saved stage moves. Use a forward fix for schema issues. Existing older Settings binaries may discard unfamiliar preference fields on save; retain the compatible Settings preservation change or keep settings writes on the newer version.
