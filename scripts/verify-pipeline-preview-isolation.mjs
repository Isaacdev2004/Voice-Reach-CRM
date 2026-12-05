/** Deployment-only guard for the existing isolated QA project. Never prints credentials. */
const staging = 'jojgdfpmaxvbhobjrsbm.supabase.co';
const fail = message => { throw Error(`Preview isolation failed: ${message}`); };
if (process.env.VERCEL_ENV !== 'preview') fail('Preview target required');
for (const key of ['NEXT_PUBLIC_SUPABASE_URL','SUPABASE_URL']) {
  if (key === 'SUPABASE_URL' && !process.env[key]) continue;
  let host; try { host = new URL(process.env[key]).hostname; } catch { fail('staging database URL unavailable'); }
  if (host !== staging) fail('staging database required');
}
if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_test_') || !process.env.CLERK_SECRET_KEY?.startsWith('sk_test_')) fail('Development Clerk required');
for (const key of ['ALLOW_LIVE_OUTBOUND','ASSISTANT_APPROVED_SENDS_ENABLED','MANAGED_SMS_PILOT_ENABLED','MYARI_AI_BILLING_ENABLED','MYARI_AI_PUBLIC_LAUNCH_VERIFIED','CONCIERGE_RETENTION_ENABLED']) if (process.env[key] === 'true') fail(`${key} must remain off`);
const token = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!token) fail('staging service credential unavailable');
if (token.split('.').length === 3) {
  let claims; try { claims = JSON.parse(Buffer.from(token.split('.')[1],'base64url')); } catch { fail('credential binding could not be verified'); }
  if (claims.ref && claims.ref !== 'jojgdfpmaxvbhobjrsbm') fail('credential project mismatch');
}
const result = await fetch(`https://${staging}/rest/v1/contacts?select=id&limit=0`, {headers:{apikey:token,authorization:`Bearer ${token}`},signal:AbortSignal.timeout(15000)});
if (!result.ok) fail('staging authorization check failed');
console.log('PASS: isolated Preview, Development Clerk, staging database authorization and outbound-off gates. No records read or written.');
