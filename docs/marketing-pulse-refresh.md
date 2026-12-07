# Marketing Pulse refresh readiness

Preserves the existing tile photography, composition and delivery/engagement calculations. Removes unsupported seasonal market claims in favor of an explicitly evergreen fallback. A successful publisher response displays the publisher's title, a bounded feed excerpt, actual publication date, source and original link. More stories expands on demand. No article bodies, customer data, AI requests or outbound communications are involved.

Sources proposed for verification: Federal Reserve press RSS and CFPB newsroom RSS, fixed HTTPS URLs in lib/marketing/pulse.ts. Live access from the runner returned network-policy 403; source availability, relevance and permitted feed-excerpt usage remain unverified. Do not enable Production until these checks pass. No local feed is currently supported; coverage is explicitly National. Existing daily MyARI educational guides remain separate and dated.

Refresh: shared server cache, four hours per publisher; authenticated Dashboard reads reuse that cache. The protected scheduled route requests stale-while-revalidate every four hours. The route reports refresh_requested rather than claiming refreshed content. Last valid cache entries survive failed revalidation; a cold failure uses evergreen content. Source dates are never replaced with retrieval dates. A live scheduled refresh has NOT been observed.

Configuration: MARKETING_PULSE_ENABLED=true only after source approval; existing CRON_SECRET must be securely bound for the scheduler. Defaults fail closed. No database migration. Rollback: disable MARKETING_PULSE_ENABLED and remove the new cron entry if released; existing CRM data and analytics are unaffected.

Cost: no new paid vendor or AI service. Two feeds at six refreshes/day are approximately 360 publisher fetches/month, shared across subscribers. Existing Vercel request/cache usage remains metered by the current plan; no new paid subscription is authorized or introduced.

Limits: manually assisted draft creation continues through existing Campaign Builder. Automated news-to-newsletter/social generation, saved stories, licensed local news and a weekly newsletter composer are not implemented in this increment. No automatic sending is introduced.

Required release evidence: live source response and usage-permission checks; observed cache refresh timestamps across a scheduled interval; authenticated Preview with actual attributed stories; final-head CI and repository approvals. Synthetic parser tests do not substitute for those gates.
