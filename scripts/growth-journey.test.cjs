const assert = require("node:assert/strict"),
  { fixture } = require("./campaign-audit/harness.cjs"),
  { base, id } = require("./growth/fixtures.cjs");
const f = fixture(),
  m = f.load("lib/growth/model"),
  { growthJourney } = f.load("lib/growth/journey");
let checks = 0;
const ok = (v) => {
  assert(v);
  checks++;
};
const goal = {
  year: 2026,
  currency: "USD",
  incomeTargetCents: 2800000,
  incomeBasis: "net",
  closingTarget: 4,
  planning: {
    averageValueCents: 40000000,
    rateBps: 250,
    brokerageShareBps: 2000,
    expensesCents: 100000,
    preferredPeriod: "month",
  },
};
const plan = m.goalPlanning(m.GoalSchema.parse(goal));
ok(plan.netPerClosingCents === 700000);
ok(plan.grossPerClosingCents === 1000000);
ok(plan.annualClosingsRequired === 4);
ok(plan.averageMonthlyClosings === 4 / 12);
ok(m.goalPlanning({ ...goal, planning: undefined }) === null);
ok(
  m.goalPlanning({ ...goal, planning: { ...goal.planning, rateBps: null } }) ===
    null,
);
ok(
  m.goalPlanning({ ...goal, incomeBasis: "gross" }).annualClosingsRequired ===
    3,
);
ok(
  m.goalPlanning({
    ...goal,
    planning: { ...goal.planning, rateBps: 0, expensesCents: 0 },
  }).annualClosingsRequired === null,
);
const entry = (n, p = {}) => ({
  id: id(n),
  reference: "Synthetic " + n,
  propertyAddress: "Example " + n,
  contactId: id(1),
  status: "potential",
  actualCloseDate: null,
  expectedCloseDate: "2026-12-20",
  grossCents: 1000000,
  netCents: 700000,
  weightedNetCents: 350000,
  ...p,
});
const rows = [
  entry(1, { status: "closed", actualCloseDate: "2026-12-01" }),
  entry(2, {
    status: "closed",
    actualCloseDate: "2026-11-01",
    netCents: 1000000,
  }),
  entry(3, { status: "pending", weightedNetCents: 560000 }),
  entry(4),
  entry(5, { status: "canceled" }),
  entry(6, { expectedCloseDate: null }),
  entry(7, { expectedCloseDate: "2026-01-01" }),
];
const context = {
  year: 2026,
  period: "month",
  start: "2026-12-01",
  end: "2027-01-01",
  targetCents: 2800000,
  annualEarnedCents: 700000,
  annualClosings: 1,
  incomeBasis: "net",
  estimatedPerClosingCents: 700000,
};
const now = Date.parse("2026-12-05T12:00:00Z"),
  j = growthJourney(rows, context, now);
ok(j.milestones[0].achieved);
ok(!j.milestones[1].achieved);
ok(j.nextMilestone.remainingCents === 700000);
ok(j.estimatedAdditionalClosings === 3);
ok(j.weekly.closings === 1);
ok(j.weekly.netCents === 700000);
ok(j.personalBest.month === "2026-11");
ok(j.previousPeriod.netChangeCents === -300000);
ok(j.expectedMonths[11].pendingNetCents === 700000);
ok(j.expectedMonths[11].potentialNetCents === 700000);
ok(j.expectedMonths[11].weightedNetCents === 910000);
ok(j.upcoming.length === 2);
ok(j.overdue === 1);
ok(j.pace.status === "on_pace");
const empty = growthJourney(
  [],
  {
    ...context,
    targetCents: 0,
    annualEarnedCents: 0,
    annualClosings: 0,
    estimatedPerClosingCents: null,
  },
  now,
);
ok(empty.previousPeriod === null && empty.personalBest === null);
ok(empty.estimatedAdditionalClosings === null);
ok(empty.milestones.every((v) => !v.achieved));
ok(
  growthJourney(rows, { ...context, contactId: id(99) }, now).pace.status ===
    "contact_scope",
);
ok(
  growthJourney(
    rows,
    { ...context, start: "2027-01-01", end: "2028-01-01" },
    now,
  ).pace.status === "not_started",
);
const many = Array.from({ length: 15 }, (_, i) => entry(i + 20));
ok(growthJourney(many, context, now).upcoming.length === 8);
ok(
  m.GoalSchema.safeParse({
    ...goal,
    planning: { ...goal.planning, rateBps: 10001 },
  }).success === false,
);
console.log(
  JSON.stringify({
    result: "PASS",
    checks,
    scope:
      "Planning uses original commission engine; deterministic milestones, pace, expected months, personal records, previous-period/weekly facts, missing history, timeline bounds and no automatic writes.",
  }),
);
