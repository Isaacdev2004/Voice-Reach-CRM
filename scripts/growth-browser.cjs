/* Actual React views and API handlers; synthetic auth, billing and database only. */
const fs = require("node:fs"),
  path = require("node:path"),
  http = require("node:http"),
  assert = require("node:assert/strict"),
  esbuild = require("esbuild");
const { fixture } = require("./campaign-audit/harness.cjs"),
  { base, closed } = require("./growth/fixtures.cjs");
(async () => {
  const f = fixture(),
    year = new Date().getFullYear();
  process.env.GROWTH_TRACKER_ENABLED = "true";
  f.stubs["server-only"] = {};
  f.stubs["@/lib/billing/settings-store"] = {
    loadSavedSettings: async () => ({
      billing: { subscriptionStatus: "trialing" },
    }),
  };
  f.stubs["@/lib/assistant/config"] = { assistantAccess: async () => false };
  f.tables.business_growth_records = [];
  const seed = (n, type, payload, owner = f.owner) => ({
    id: f.id(n),
    owner_id: owner,
    record_type: type,
    payload,
    version: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
  f.tables.business_growth_records.push(
    seed(10, "goal", {
      year,
      currency: "USD",
      incomeTargetCents: 10000000,
      incomeBasis: "net",
      closingTarget: 10,
    }),
    seed(11, "revenue", {
      ...closed,
      actualCloseDate: `${year}-01-02`,
      receivedDate: `${year}-01-03`,
      expectedCloseDate: `${year}-01-02`,
    }),
    seed(12, "revenue", {
      ...base,
      reference: "Synthetic pending",
      status: "pending",
      expectedCloseDate: `${year}-12-20`,
      probabilityBps: 8000,
    }),
    seed(13, "revenue", {
      ...base,
      reference: "Synthetic potential",
      expectedCloseDate: `${year}-12-25`,
      probabilityBps: 5000,
    }),
    seed(
      14,
      "revenue",
      { ...base, reference: "OTHER WORKSPACE PRIVATE" },
      "other",
    ),
  );
  f.tables.contacts.push({
    id: f.id(1),
    owner_id: f.owner,
    first_name: "Synthetic",
    last_name: "Contact",
    phone: "+14075550101",
  });
  let failNext = false,
    saves = 0;
  const receipts = new Map();
  f.stubs["@/lib/supabaseAdmin"].supabaseAdmin.rpc = async (name, p) => {
    saves++;
    if (failNext) {
      failNext = false;
      return { error: { message: "synthetic unavailable" } };
    }
    const key = p.p_owner + p.p_operation,
      signature = JSON.stringify(p);
    if (receipts.has(key)) {
      const old = receipts.get(key);
      return old.signature === signature
        ? { data: old.row, error: null }
        : { error: { message: "GROWTH_CONFLICT" } };
    }
    const old = f.tables.business_growth_records.find((x) => x.id === p.p_id);
    if (old && old.owner_id !== p.p_owner)
      return { error: { message: "GROWTH_NOT_FOUND" } };
    if ((old?.version ?? 0) !== p.p_expected)
      return { error: { message: "GROWTH_CONFLICT" } };
    const row = seed(99, p.p_kind, p.p_payload, p.p_owner);
    row.id = p.p_id;
    row.version = (old?.version ?? 0) + 1;
    if (old) Object.assign(old, row);
    else f.tables.business_growth_records.push(row);
    receipts.set(key, { signature, row: { ...row } });
    return { data: row, error: null };
  };
  const routes = {
    "/api/growth": f.load("app/api/growth/route").GET,
    "/api/growth/access": f.load("app/api/growth/access/route").GET,
    "/api/growth/save": f.load("app/api/growth/save/route").POST,
    "/api/growth/export": f.load("app/api/growth/export/route").GET,
  };
  const stub = {
    "next/image": `import React from 'react';export default function Image({fill,priority,unoptimized,sizes,...p}){return React.createElement('img',p)}`,
    "@clerk/nextjs": `export const useUser=()=>({user:{id:'${f.owner}'},isLoaded:true});`,
    "next/navigation": `export const usePathname=()=>location.pathname;export const useSearchParams=()=>new URLSearchParams(location.search);`,
    "next/link": `import React from 'react';export default function Link(p){return React.createElement('a',p,p.children)}`,
    "@/components/ai/ai-assistant-context": `export const useAiAssistant=()=>({openAssistant:()=>{throw Error('Unauthorized AI action')}});`,
    "@/lib/hooks/use-contacts": `export const useContactDirectory=()=>({contacts:[],loading:false,error:null});`,
  };
  const built = await esbuild.build({
    stdin: {
      contents: `import React from 'react';import {createRoot} from 'react-dom/client';import {GrowthAccessProvider} from './components/growth/access';import {GrowthWorkspace,GrowthDashboardCard} from './components/growth/workspace';createRoot(document.getElementById('app')).render(<GrowthAccessProvider>{location.pathname==='/dashboard'?<GrowthDashboardCard/>:<GrowthWorkspace/>}</GrowthAccessProvider>);`,
      resolveDir: process.cwd(),
      loader: "tsx",
    },
    bundle: true,
    write: false,
    platform: "browser",
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [
      {
        name: "synthetic-boundaries",
        setup(b) {
          b.onResolve({ filter: /.*/ }, (a) =>
            stub[a.path] ? { path: a.path, namespace: "stub" } : undefined,
          );
          b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({
            contents: stub[a.path],
            loader: "js",
            resolveDir: process.cwd(),
          }));
        },
      },
    ],
  });
  const css = fs.readFileSync(
    process.env.GROWTH_BROWSER_CSS || "/tmp/isv-registration.css",
    "utf8",
  );
  let origin;
  const server = http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url, origin);
      if (u.pathname === "/brand/heroes/campaign-library-interior.png") {
        res.setHeader("Content-Type", "image/png");
        return res.end(
          fs.readFileSync("public/brand/heroes/campaign-library-interior.png"),
        );
      }
      if (u.pathname === "/bundle.js") {
        res.setHeader("Content-Type", "application/javascript");
        return res.end(built.outputFiles[0].text);
      }
      if (u.pathname === "/styles.css") {
        res.setHeader("Content-Type", "text/css");
        return res.end(css);
      }
      if (u.pathname === "/api/growth/links") {
        res.setHeader("Content-Type", "application/json");
        return res.end(
          JSON.stringify({ success: true, available: false, records: [] }),
        );
      }
      if (routes[u.pathname]) {
        let body = "";
        for await (const chunk of req) body += chunk;
        const r = await routes[u.pathname](
          new Request(u, {
            method: req.method,
            headers: { ...req.headers, origin },
            ...(body ? { body } : {}),
          }),
        );
        res.writeHead(r.status, Object.fromEntries(r.headers));
        return res.end(Buffer.from(await r.arrayBuffer()));
      }
      if (u.pathname.startsWith("/api/")) {
        res.statusCode = 404;
        return res.end("{}");
      }
      res.setHeader("Content-Type", "text/html");
      res.end(
        '<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/styles.css"><title>MyARI Growth · synthetic acceptance</title><body class="bg-ivory text-ink"><div style="padding:12px 24px;background:#f3ede3;font-size:14px">MyARI · Synthetic development acceptance · No live financial data</div><div id="app"></div><script src="/bundle.js"></script></body></html>',
      );
    } catch (e) {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: e.message }));
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  origin = `http://127.0.0.1:${server.address().port}`;
  const { chromium } = require("playwright-core"),
    browser = await chromium.launch({
      headless: true,
      ...(fs.existsSync("/usr/bin/chromium")
        ? { executablePath: "/usr/bin/chromium" }
        : {}),
      args: ["--no-sandbox"],
    });
  const context = await browser.newContext({
      viewport: { width: 1440, height: 1050 },
    }),
    page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (r) =>
    r.request().url().startsWith(origin) ? r.continue() : r.abort(),
  );
  let checks = 0;
  const ok = (v) => {
    assert(v);
    checks++;
  };
  const shots = path.resolve("docs/growth-tracker/screenshots");
  fs.mkdirSync(shots, { recursive: true });
  try {
    await page.goto(origin + "/dashboard/goals");
    await page
      .getByRole("button", { name: "Record transaction", exact: true })
      .waitFor({ state: "visible" });
    await page.waitForFunction(
      () =>
        !document
          .querySelector("button[disabled]")
          ?.textContent?.includes("Record transaction"),
    );
    await page.getByText("Synthetic pending", { exact: true }).waitFor();
    ok(
      !(await page.locator("body").innerText()).includes(
        "OTHER WORKSPACE PRIVATE",
      ),
    );
    ok((await page.locator("body").innerText()).includes("$7,000"));
    ok(
      (await page
        .getByRole("button", { name: "Review growth insights with AI" })
        .count()) === 0,
    );
    await page.screenshot({ path: shots + "/desktop.png", fullPage: true });
    await page
      .getByRole("button", { name: "Record transaction", exact: true })
      .click();
    await page
      .getByText("Reference & advanced linking", { exact: true })
      .click();
    await page
      .getByLabel("Transaction name / reference", { exact: true })
      .fill("Synthetic new buyer");
    await page
      .getByLabel("Property / transaction address", { exact: true })
      .fill("456 Fictional Coast Lane");
    await page
      .getByLabel("Sale / transaction value (USD)", { exact: true })
      .fill("350000");
    await page.getByLabel("Commission rate (%)", { exact: true }).fill("2.75");
    await page.getByLabel("Brokerage share (%)", { exact: true }).fill("25");
    await page
      .getByText("Referral fees & other expenses", { exact: true })
      .click();
    await page.getByLabel("Referral fee (USD)", { exact: true }).fill("300");
    await page
      .getByLabel("Transaction fees (USD)", { exact: true })
      .fill("500");
    await page
      .getByLabel("Additional deductions (USD)", { exact: true })
      .fill("0");
    ok((await page.getByRole("dialog").innerText()).includes("$6,418.75"));
    await page.screenshot({
      path: shots + "/transaction-editor.png",
      fullPage: true,
    });
    failNext = true;
    await page
      .getByRole("button", { name: "Save transaction", exact: true })
      .click();
    await page.getByRole("alert").waitFor();
    ok(
      (await page
        .getByLabel("Transaction name / reference", { exact: true })
        .inputValue()) === "Synthetic new buyer",
    );
    ok(f.tables.business_growth_records.length === 5);
    await page
      .getByRole("button", { name: "Save transaction", exact: true })
      .click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    ok(f.tables.business_growth_records.length === 6);
    ok(saves === 2);
    await page.reload();
    await page.getByText("Synthetic new buyer", { exact: true }).waitFor();
    ok(true);
    await page
      .getByRole("button", { name: "Personalize goals", exact: true })
      .click();
    await page
      .getByLabel("Annual commission goal (USD)", { exact: true })
      .fill("120000");
    await page.getByRole("button", { name: "Save goals", exact: true }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    ok(
      f.tables.business_growth_records.find((x) => x.record_type === "goal")
        .payload.incomeTargetCents === 12000000,
    );
    const download = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Export commissions", exact: true })
      .click();
    const d = await download;
    const csv = fs.readFileSync(await d.path(), "utf8");
    ok(
      csv.includes("Synthetic new buyer") &&
        !csv.includes("OTHER WORKSPACE PRIVATE"),
    );
    await page
      .getByLabel("Report period", { exact: true })
      .selectOption("month");
    await page.getByLabel("Report month", { exact: true }).waitFor();
    ok(true);
    await page
      .getByLabel("Report period", { exact: true })
      .selectOption("quarter");
    await page.getByLabel("Report quarter", { exact: true }).waitFor();
    ok(true);
    await page
      .getByLabel("Report period", { exact: true })
      .selectOption("year");
    await page
      .getByRole("button", { name: "Record transaction", exact: true })
      .click();
    const count = saves;
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    ok(saves === count);
    for (const [name, width, height] of [
      ["tablet", 768, 1024],
      ["mobile", 390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await page.screenshot({
        path: shots + "/" + name + ".png",
        fullPage: true,
      });
      ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(origin + "/dashboard");
    await page.getByRole("heading", { name: "Your Growth Journey" }).waitFor();
    await page.getByText("$120,000.00", { exact: true }).waitFor();
    await page.screenshot({
      path: shots + "/dashboard-card.png",
      fullPage: true,
    });
    ok(true);
    f.tables.business_growth_records.length = 0;
    await page.goto(origin + "/dashboard/goals");
    await page
      .getByRole("heading", {
        name: "What does success look like for you?",
        exact: true,
      })
      .waitFor();
    await page.screenshot({
      path: shots + "/guided-empty.png",
      fullPage: true,
    });
    await page
      .getByRole("button", { name: "Skip for now", exact: true })
      .click();
    await page.reload();
    await page
      .getByRole("heading", {
        name: "Your vision is ready when you are.",
        exact: true,
      })
      .waitFor();
    ok(true);
    await page
      .getByRole("button", { name: "Start my growth plan", exact: true })
      .click();
    await page
      .getByLabel("Annual commission goal (USD)", { exact: true })
      .fill("84000");
    await page.getByLabel("Annual closing goal", { exact: true }).fill("12");
    await page
      .getByLabel("Average transaction value (USD)", { exact: true })
      .fill("400000");
    await page
      .getByLabel("Planning commission rate (%)", { exact: true })
      .fill("2.5");
    await page
      .getByLabel("Planning brokerage share (%)", { exact: true })
      .fill("20");
    await page
      .getByLabel("Average transaction expenses (USD)", { exact: true })
      .fill("1000");
    await page
      .getByLabel("Preferred reporting period", { exact: true })
      .selectOption("quarter");
    ok((await page.getByRole("dialog").innerText()).includes("$7,000.00"));
    await page.screenshot({
      path: shots + "/guided-planning.png",
      fullPage: true,
    });
    await page.getByRole("button", { name: "Save goals", exact: true }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await page.waitForFunction(
      () =>
        document.querySelector('[aria-label="Report period"]').value ===
        "quarter",
    );
    ok(f.tables.business_growth_records[0].payload.planning.rateBps === 250);
    await page.reload();
    await page.waitForFunction(
      () =>
        document.querySelector('[aria-label="Report period"]').value ===
        "quarter",
    );
    ok(true);
    await page.goto(
      origin + "/dashboard/goals?contactId=" + f.id(1) + "&record=1",
    );
    await page.getByRole("dialog").waitFor();
    ok(
      (await page
        .getByLabel("Associated contact", { exact: true })
        .inputValue()) === f.id(1),
    );
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    ok(f.tables.business_growth_records.length === 1);
    ok(errors.length === 0);
    ok(
      f.tables.outbound_messages.length === 0 &&
        f.tables.campaign_recipients.length === 0,
    );
    console.log(
      JSON.stringify({
        result: "PASS",
        checks,
        scope:
          "Actual React and API code; synthetic trial auth, database, contacts and AI boundaries. Desktop/tablet/mobile, failed-save retry, persistence, calculation, goals, export, filters, tenant exclusion and no outbound.",
        screenshots: shots,
      }),
    );
  } finally {
    await browser.close();
    await new Promise((r) => server.close(r));
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
