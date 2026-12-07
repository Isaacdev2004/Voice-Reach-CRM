import { apiOk, withApiHandler } from "@/lib/api-response";
import { requireUserId } from "@/lib/auth";
import { readMarketingPulse } from "@/lib/marketing/pulse-server";
export const GET = withApiHandler(async () => {
  await requireUserId();
  if (process.env.MARKETING_PULSE_ENABLED !== "true") return apiOk({ stories: [], retrievedAt: null, enabled: false });
  return apiOk({ ...await readMarketingPulse(), enabled: true });
});
