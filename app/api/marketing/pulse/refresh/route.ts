import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { apiError, apiOk, withApiHandler } from "@/lib/api-response";
import { PULSE_CACHE_TAG, readMarketingPulse } from "@/lib/marketing/pulse-server";
export const GET = withApiHandler(async request => {
  const secret = process.env.CRON_SECRET;
  const provided = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret ?? ""}`;
  if (!secret || Buffer.byteLength(provided) !== Buffer.byteLength(expected) || !timingSafeEqual(Buffer.from(provided), Buffer.from(expected))) return apiError("Unauthorized", { status: 401 });
  if (process.env.MARKETING_PULSE_ENABLED !== "true" || process.env.MARKETING_PULSE_ZERO_COST_VERIFIED !== "true") return apiOk({ enabled: false });
  revalidateTag(PULSE_CACHE_TAG, "max");
  const edition = await readMarketingPulse();
  return apiOk({ status: "refresh_requested", retrievedAt: edition.retrievedAt, storyCount: edition.stories.length });
});
