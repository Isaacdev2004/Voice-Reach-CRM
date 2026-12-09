/** Internal testing access, independent of CRM/AI subscriptions. Never grants cross-tenant access. */
export function campaignDiagnosticsAllowed(actor: string, env: NodeJS.ProcessEnv = process.env) {
  return !!actor && (env.CAMPAIGN_DIAGNOSTICS_OWNER_IDS ?? "").split(",").map(id => id.trim()).filter(Boolean).includes(actor);
}
