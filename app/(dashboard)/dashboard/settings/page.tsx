import { requireUserId } from "@/lib/auth";
import { OWNER_SMS_OWNER_ID } from "@/lib/messaging/owner-sms/store";
import { SettingsWorkspacePage } from "@/components/pages/stitch/SettingsWorkspacePage";
import { Suspense } from "react";

export default async function SettingsPage() {
  const actor = await requireUserId();
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-taupe">Loading settings…</div>
      }
    >
      {actor === OWNER_SMS_OWNER_ID && (
        <aside className="mx-4 mt-4 rounded-xl border border-outline-variant/25 bg-ivory p-4 md:mx-8">
          <a
            href="/dashboard/settings/sms-consent"
            className="font-medium text-rose-gold-deep underline"
          >
            SMS consent · Review submissions, evidence and withdrawals
          </a>
        </aside>
      )}
      <SettingsWorkspacePage />
    </Suspense>
  );
}
