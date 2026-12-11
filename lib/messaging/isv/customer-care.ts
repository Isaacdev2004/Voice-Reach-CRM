import "server-only";
import { OWNER_SMS_OWNER_ID } from "@/lib/messaging/owner-sms/store";

export const customerCareSender = {
  ownerId: OWNER_SMS_OWNER_ID,
  number: "+18339977884",
} as const;

export function inboundCustomerCareAccount(): string | null {
  const account = process.env.CUSTOMER_CARE_833_ACCOUNT_SID?.trim();
  if (process.env.CUSTOMER_CARE_833_WEBHOOKS_ENABLED !== "true" ||
      !account || !/^AC[0-9a-f]{32}$/i.test(account) ||
      !process.env.APP_BASE_URL?.startsWith("https://")) return null;
  return account;
}
