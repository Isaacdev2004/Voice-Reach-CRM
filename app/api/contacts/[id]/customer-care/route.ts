import { apiError, apiOk, withApiHandler } from "@/lib/api-response";
import { requireUserId } from "@/lib/auth";
import { normalizeE164 } from "@/lib/communications/inbound";
import { isUuid } from "@/lib/contacts/is-uuid";
import { customerCareSender } from "@/lib/messaging/isv/customer-care";
import { supabaseAdmin as db } from "@/lib/supabaseAdmin";

export const GET = withApiHandler<{ params: Promise<{ id: string }> }>(async (_request, context) => {
  const owner = await requireUserId();
  const { id } = await context.params;
  if (owner !== customerCareSender.ownerId || typeof id !== "string" || !isUuid(id))
    return apiError("Conversation not found.", { status: 404 });

  const [contact, assignment] = await Promise.all([
    db.from("contacts").select("phone,dnc,opt_out_requested").eq("owner_id", owner).eq("id", id).maybeSingle(),
    db.from("isv_sms_assignments").select("id").eq("owner_id", owner)
      .eq("from_number", customerCareSender.number).eq("active", true).maybeSingle(),
  ]);
  const unavailable = () => apiError("Customer Care history is temporarily unavailable.", { status: 503 });
  if (contact.error || assignment.error) return unavailable();
  if (!contact.data || !assignment.data)
    return apiError("Conversation not found.", { status: 404 });

  const phone = normalizeE164(contact.data.phone ?? "");
  const [messages, suppression] = await Promise.all([
    db.from("isv_inbound_messages").select("message_sid,body,kind,created_at")
      .eq("owner_id", owner).eq("assignment_id", assignment.data.id).eq("contact_id", id)
      .order("created_at", { ascending: false }).limit(50),
    phone
      ? db.from("communication_suppressions").select("phone")
          .eq("owner_id", owner).eq("phone", phone).eq("channel", "sms").limit(1)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (messages.error || suppression.error) return unavailable();
  return apiOk({
    messages: messages.data,
    optedOut: contact.data.dnc || contact.data.opt_out_requested || !!suppression.data?.length,
  });
});
