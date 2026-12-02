import { z } from "zod";
import { requireUserId } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";
import {
  reviewSubmission,
  OWNER_SMS_OWNER_ID,
} from "@/lib/messaging/owner-sms/store";
const Body = z
  .object({
    receiptId: z.string().uuid(),
    verified: z.boolean(),
    method: z.enum(["recorded_call", "written_confirmation"]),
    reference: z.string().trim().min(10).max(500),
  })
  .strict();
export async function POST(request: Request) {
  try {
    const actor = await requireUserId();
    if (actor !== OWNER_SMS_OWNER_ID)
      return apiError("Not authorized.", { status: 403 });
    if (request.headers.get("origin") !== new URL(request.url).origin)
      return apiError("Invalid origin.", { status: 403 });
    const text = await request.text();
    if (Buffer.byteLength(text) > 2048)
      return apiError("Request too large.", { status: 413 });
    const b = Body.safeParse(JSON.parse(text));
    if (!b.success)
      return apiError("Document the actual verification evidence.", {
        status: 400,
      });
    return apiSuccess(await reviewSubmission(actor, b.data));
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    return apiError(
      code === "Unauthorized"
        ? "Sign in required."
        : "Review could not be saved.",
      {
        status:
          code === "Unauthorized" ? 401 : code === "not_found" ? 404 : 503,
      },
    );
  }
}
