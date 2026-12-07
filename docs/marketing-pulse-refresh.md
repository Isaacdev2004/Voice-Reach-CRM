# Marketing Pulse — zero-additional-cost release gate

## Implemented in existing PR81

The current Dashboard tile composition, name, imagery and performance calculations are retained. Its existing header includes a small Ideas & drafts control; the expanded library uses the existing accessible modal and Brand Kit context. There is no new CMS, database, paid service or recurring AI generation.

Original, source-controlled editorial library:

- 365 daily real-estate/business actions (73 five-step professional workflows).
- 365 companion social-media briefs (five useful formats for each topic).
- 52 weekly newsletter drafts, 52 lead-conversion strategies, 52 past-client engagement ideas and 52 productivity recommendations.
- 12 monthly campaign concepts, 12 accurately calculated US holiday/calendar prompts and buyer/seller education outlines.

These are evergreen educational prompts. They contain no asserted current rates, prices, market statistics or invented client achievements. The displayed edition date is a rotation date, not a news publication date. Rotation uses the explicitly labeled New York editorial calendar; holiday ideas are labeled US and are optional. No device location is requested. A focused/open Dashboard updates its educational selection locally after the date changes; this does not refetch analytics or news. A 53rd partial week repeats the final weekly edition; leap day reuses an educational selection.

Newsletter links open the existing Campaign Builder with a whitelisted weekly ID and one email step. Existing unsaved-change confirmation, recovery, autosave, authorization and activation safeguards remain. No recipients are selected and no activation/provider call is made. Existing sender merge fields populate professional details in personalized preview. Missing brokerage is a required review issue in the existing renderer. Brand Kit name/logo/colors appear in the editorial preview without another settings request. Existing campaign emails are plain text: logo and color artwork are NOT embedded into email delivery. Rich HTML email is a capability gap, not silently claimed.

## Actual cost findings and activation policy

Read-only billing inspection on December 7, 2026 found existing Vercel Pro billing plus metered function/storage charges. The returned report total was USD14.02693872343 across the provider's reported period November 30–December 7 UTC. This is existing account usage, NOT a Marketing Pulse bill. The connector did not expose remaining included resource allowances/credits sufficient to prove another invocation is free. Supabase organization plan is Pro; remaining included usage was not available through the connected tools. This implementation adds zero Supabase tables, objects, queries or storage bytes.

Authored JSON: 69,524 source bytes; 61,753 minified content bytes; 18,265 gzip bytes. This excludes application code and is not a production-bundle or billing guarantee. Static delivery/deployment storage can still be metered on an existing paid account. Therefore a strict USD0 TOTAL incremental monthly cost cannot currently be certified. Do not publish this increment until its static delivery/storage fits verified existing allowances. No new hosted Preview deployment is created for this increment under the zero-cost instruction; browser evidence is local and synthetic.

External refresh is OFF by construction:

- The proposed marketing cron entry is removed from vercel.json. Existing unrelated cron entries remain unchanged.
- NEXT_PUBLIC_MARKETING_PULSE_EXTERNAL_REFRESH_ENABLED defaults off, so ordinary logins make zero news API requests.
- MARKETING_PULSE_ZERO_COST_VERIFIED defaults off; readMarketingPulse returns budgetBlocked before any publisher request or cache access.
- MARKETING_PULSE_ENABLED and the protected cron route cannot override that cost-verification gate. Existing CRON_SECRET still protects the route.
- If allowances cannot be proved or approach their limit, leave/revert those feature-specific switches off. Never pause the whole CRM or change global spend settings.

No new license, API subscription, AI request, scheduling subscription or paid photo is introduced. A future approved daily refresh would use at most two shared publisher feeds with a 24-hour successful-result cache, approximately 60 initial fetches/month, not per-login retrieval. Cold failure retries and distributed usage headroom must be bounded/verified BEFORE that optional path is activated; no hard global usage guarantee is claimed by the current cache alone. No budget decision is based solely on subscriber count. Reaching 200 paying subscribers is a manual cost/feature REVIEW milestone and never enables spending automatically.

## Source permissions: not yet verified

Candidate information sources: existing Freddie Mac PMMS infrastructure, Federal Reserve Board/FRED, HUD, Census, Fannie Mae and explicitly licensed regional feeds. Public accessibility or government branding is not proof that all third-party material can be commercially reused. Official feed retrieval and the specific publisher's commercial-use conditions must be checked before enabling source excerpts. The current parser accepts only fixed HTTPS publisher hosts, actual supplied dates and bounded sanitized feed excerpts; no article-body crawling or paid data access exists.

The runner's HTTPS policy excludes these publisher hosts; earlier source attempts returned proxy403. This is an access result, not publisher permission or denial. Only Federal Reserve Board and CFPB candidate feed URLs are currently coded; additional sources remain candidates until verified. No live-source, automated-refresh or actual-current-news PASS is claimed. No local coverage is invented; optional news coverage is explicitly National.

## Founder editing

Existing repository editing/review can change lib/marketing/editorial/workflows.json and weeks.json. Edits can replace an outdated entry while preserving stable weekly positions; a normal PR/CI/release publishes them. Existing saved campaign drafts remain unchanged. The modal can preview a future calendar edition. There is no existing in-app shared editorial administration system to reuse, so an in-app founder-only article/pinning interface is NOT implemented. No subscriber is granted staff rights and no new CMS is built.

## Verification and release

Parser/auth/cron tests validate sanitization, dated source isolation, duplicate rejection and disabled defaults. Library tests cover all requested counts, unique authored bodies, complete 365-day and 52-week cycles, time zones, leap-year behavior, seasonal/holiday dates, invalid IDs and draft-only newsletter mapping. Local actual-component browser tests cover desktop/mobile, all 52 choices, future calendar previews, Brand Kit identity, Escape/focus behavior, WCAG, zero news/provider requests and zero writes. These are synthetic browser results, not hosted authenticated acceptance.

TypeScript, targeted lint, optimized build and exact-head CI must pass before release. Dashboard PR79/80 are independent and must not wait for this optional increment. No Production migration is required.

Rollback: revert the Marketing Pulse increment or keep its optional refresh switches off. The editorial library has no mutable database records. Existing campaigns, subscriber settings, financial records and consent remain untouched. Never remove unrelated cron entries.
