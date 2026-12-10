import { apiOk, withApiHandler } from "@/lib/api-response";
import { requireUserId } from "@/lib/auth";
import { reviewCampaignLaunch } from "@/lib/campaigns/launch-review";
import { z } from "zod";
export const GET = withApiHandler<{params: Promise<{campaignId: string}>}>(async (_request, context) => {
  const owner = await requireUserId();
  const id = z.string().uuid().parse((await context.params).campaignId);
  const { campaign: _campaign, ...review } = await reviewCampaignLaunch(owner, id);
  return apiOk(review);
});
