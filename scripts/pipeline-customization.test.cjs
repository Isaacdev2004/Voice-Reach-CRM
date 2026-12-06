const assert = require("node:assert/strict"),
  { fixture } = require("./campaign-audit/harness.cjs");
(async () => {
  const f = fixture(),
    route = f.load("app/api/contacts/pipeline/route"),
    config = f.load("lib/contacts/pipeline/configuration"),
    financial = f.load("lib/contacts/pipeline/financials"),
    { base, closed } = require("./growth/fixtures.cjs");
  let checks = 0;
  const ok = (v) => {
      assert(v);
      checks++;
    },
    db = f.stubs["@/lib/supabaseAdmin"].supabaseAdmin;
  let calls = 0;
  db.rpc = async (name, p) => {
    calls++;
    ok(p.p_owner === f.owner);
    return { data: { ownerId: f.owner, configured: false } };
  };
  delete process.env.PIPELINE_CUSTOMIZATION_ENABLED;
  let r = await route.GET(
    new Request("https://myari.test/api/contacts/pipeline"),
  );
  ok(r.status === 200);
  ok(calls === 0);
  process.env.PIPELINE_CUSTOMIZATION_ENABLED = "true";
  r = await route.GET(new Request("https://myari.test/api/contacts/pipeline"));
  ok(r.status === 200);
  r = await route.GET(
    new Request("https://myari.test/api/contacts/pipeline?ownerId=other"),
  );
  ok(r.status === 400);
  r = await route.POST(
    new Request("https://myari.test/api/contacts/pipeline", {
      method: "POST",
      headers: { origin: "https://evil.test" },
      body: "{}",
    }),
  );
  ok(r.status === 403);
  const body = { action: "initialize", operationId: f.id(10), data: {} };
  r = await route.POST(
    new Request("https://myari.test/api/contacts/pipeline", {
      method: "POST",
      headers: { origin: "https://myari.test" },
      body: JSON.stringify({ ...body, ownerId: "other" }),
    }),
  );
  ok(r.status === 400);
  db.rpc = async () => ({ data: { ownerId: "other" } });
  r = await route.GET(new Request("https://myari.test/api/contacts/pipeline"));
  ok(r.status === 503);
  f.actor("");
  r = await route.GET(new Request("https://myari.test/api/contacts/pipeline"));
  ok(r.status === 401);
  ok(!config.PipelineQuery.safeParse({ groupBy: "assignee" }).success);
  ok(!config.PipelineQuery.safeParse({ pageSize: 30000 }).success);
  ok(
    !config.PipelineMutation.safeParse({
      ...body,
      action: "move",
      data: {
        contactId: f.id(1),
        stageId: f.id(2),
        expectedType: "Cold Lead",
        expectedPositionVersion: -1,
      },
    }).success,
  );
  const rows = [
    {
      id: f.id(11),
      owner_id: f.owner,
      stage_id: f.id(1),
      group_keys: ["v:buyer", "v:buyer"],
      payload: { ...base, contactId: f.id(1) },
    },
    {
      id: f.id(12),
      owner_id: f.owner,
      stage_id: f.id(1),
      group_keys: ["v:buyer"],
      payload: { ...closed, contactId: f.id(1) },
    },
  ];
  const amounts = financial.pipelineFinancials(f.owner, rows);
  ok(amounts.buckets["v:buyer|" + f.id(1)].earned > 0);
  ok(amounts.buckets["v:buyer|" + f.id(1)].potential > 0);
  ok(
    amounts.contacts[f.id(1)].earned ===
      amounts.buckets["v:buyer|" + f.id(1)].earned,
  );
  assert.throws(() => financial.pipelineFinancials("other", rows));
  checks++;
  assert.throws(() =>
    financial.pipelineFinancials(f.owner, [rows[0], rows[0]]),
  );
  checks++;
  console.log(
    JSON.stringify({
      result: "PASS",
      checks,
      scope:
        "Disabled paths, authentication, owner injection, origin, bounded reads, unsupported fields, ledger-derived amounts and tenant/duplicate rejection",
    }),
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
