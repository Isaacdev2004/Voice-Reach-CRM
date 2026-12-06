import { RevenueSchema, calculateCommission } from "@/lib/growth/model";
export type CommissionTotals = {
  potential: number;
  pending: number;
  earned: number;
  received: number;
};
export function pipelineFinancials(
  owner: string,
  rows: {
    id: string;
    owner_id: string;
    payload: unknown;
    stage_id: string;
    group_keys: string[];
  }[],
) {
  const buckets: Record<string, CommissionTotals> = {},
    contacts: Record<string, CommissionTotals> = {};
  const seen = new Set<string>();
  for (const row of rows) {
    if (row.owner_id !== owner || seen.has(row.id))
      throw Error("Invalid financial scope");
    seen.add(row.id);
    const r = RevenueSchema.parse(row.payload);
    if (!r.contactId) throw Error("Missing contact");
    const c = calculateCommission(r);
    const item = { potential: 0, pending: 0, earned: 0, received: 0 };
    if (r.status === "closed" && r.actualConfirmed && r.actualCloseDate) {
      item.earned = c.netCents;
      item.received = r.receivedCents;
    } else if (r.status === "pending") item.pending = c.netCents;
    else if (r.status === "potential") item.potential = c.netCents;
    const add = (target: Record<string, CommissionTotals>, key: string) => {
      target[key] ??= { potential: 0, pending: 0, earned: 0, received: 0 };
      for (const field of [
        "potential",
        "pending",
        "earned",
        "received",
      ] as const)
        target[key][field] += item[field];
    };
    for (const key of new Set(row.group_keys))
      add(buckets, `${key}|${row.stage_id}`);
    add(contacts, r.contactId);
  }
  return { buckets, contacts };
}
