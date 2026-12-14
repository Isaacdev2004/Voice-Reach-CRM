import { normalizeBillingPeriod, type BillingPeriod } from "./billing-period";
import { planById, type PlanId } from "@/lib/billing/plans";

const STORAGE_KEY = "ari_pending_plan";
const PERIOD_KEY = "ari_pending_billing_period";

function withStorage<T>(operation: (storage: Storage) => T, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    return operation(window.localStorage);
  } catch {
    // The plan in the signup URL still works when browser storage is unavailable.
    return fallback;
  }
}

export function rememberPendingPlan(
  planId: string | null | undefined,
  billingPeriod: BillingPeriod = "monthly",
) {
  if (!planId || !planById(planId)) return clearPendingPlan();
  withStorage((storage) => {
    storage.setItem(STORAGE_KEY, planId);
    storage.setItem(PERIOD_KEY, billingPeriod);
  }, undefined);
}

export function readPendingPlan(): PlanId | null {
  const raw = withStorage((storage) => storage.getItem(STORAGE_KEY), null);
  return raw && planById(raw) ? (raw as PlanId) : null;
}

export function readPendingBillingPeriod(): BillingPeriod {
  return normalizeBillingPeriod(withStorage((storage) => storage.getItem(PERIOD_KEY), null));
}

export function clearPendingPlan() {
  withStorage((storage) => {
    storage.removeItem(STORAGE_KEY);
    storage.removeItem(PERIOD_KEY);
  }, undefined);
}
