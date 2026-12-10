import { apiOk, withApiHandler } from "@/lib/api-response";
import { requireUserId } from "@/lib/auth";
import { campaignDiagnosticsAllowed } from "@/lib/campaigns/diagnostics-access";
import { isLiveOutboundAllowed } from "@/lib/billing/live-outbound";
import { isLiveProvidersConfigured, listAdapters } from "@/lib/providers/registry";

export const GET = withApiHandler(async () => {
  const owner = await requireUserId();
  const diagnostics = campaignDiagnosticsAllowed(owner);
  const configured = isLiveProvidersConfigured();
  const liveOutboundAllowed = isLiveOutboundAllowed();
  const providersReady = configured.voicemail || configured.sms || configured.email;
  return apiOk({
    configured,
    adapters: listAdapters(),
    liveOutboundAllowed,
    canSendLive: liveOutboundAllowed && providersReady,
    missing: {
      voicemail: configured.voicemail
        ? null
        : diagnostics ? "Add SLYBROADCAST_USERNAME, SLYBROADCAST_PASSWORD, and SLYBROADCAST_CALLER_ID in Vercel." : "Voicemail setup is required. Contact MyARI support.",
      sms: configured.sms
        ? null
        : diagnostics ? "Add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER in Vercel." : "SMS setup or carrier approval is pending. Contact MyARI support.",
      email: configured.email
        ? null
        : diagnostics ? "Add RESEND_API_KEY and RESEND_FROM_EMAIL in Vercel." : "Email setup is required. Contact MyARI support.",
    },
  });
});
