// Real Assistant and CRM launchers. Synthetic API replies only.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright-core");
const { build } = require("esbuild");
(async () => {
  const root = process.cwd();
  const bundle = await build({
    stdin: {
      resolveDir:root, loader:"jsx",contents:`
        import {createRoot} from "react-dom/client";
        import {AiAssistantProvider} from "./components/ai/ai-assistant-context";
        import {AiAssistantSidebar} from "./components/ai/ai-assistant-sidebar";
        import {AiLauncherButton} from "./components/ai/ai-launcher-button";
        createRoot(document.getElementById("root")).render(<AiAssistantProvider>
          <AiLauncherButton label="First contact" contactId="00000000-0000-4000-8000-000000000001" contactName="First" />
          <AiLauncherButton label="Second contact" contactId="00000000-0000-4000-8000-000000000002" contactName="Second" />
          <AiAssistantSidebar />
        </AiAssistantProvider>);`,
    },
    bundle:true, write:false, jsx:"automatic", loader:{".css":"empty"},
    define:{"process.env.NODE_ENV":'"development"', "process.env":"{}"},
    alias:{
      "next/navigation":path.join(root,"scripts/assistant-workspace/stubs.jsx"),
      "@clerk/nextjs":path.join(root,"scripts/assistant-workspace/stubs.jsx"),
      "next/link":path.join(root,"scripts/assistant-workspace/link.jsx"),
      "next/image":path.join(root,"scripts/contacts-browser/image.jsx"),
      "next/server":path.join(root,"scripts/contacts-browser/server.jsx"),
    },
  });
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]});
  try {
    const page=await browser.newPage();
    page.setDefaultTimeout(4500);
    const calls=[];
    await page.route("**/*",route=>{
      const req=route.request(),url=new URL(req.url());
      if(url.origin!=="http://localhost")return route.abort();
      if(url.pathname==="/dashboard/contacts")return route.fulfill({contentType:"text/html",body:'<div id="root"></div>'});
      if(url.pathname==="/api/assistant/config")return route.fulfill({json:{enabled:false}});
      if(url.pathname==="/api/ai/generate"){
        calls.push(req.postDataJSON());
        return route.fulfill({json:{success:true,data:{provider:"synthetic",output:{body:"First draft"}}}});
      }
      return route.abort();
    });
    await page.goto("http://localhost/dashboard/contacts");
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    const button=name=>page.getByRole("button",{name,exact:true}).first();
    const brief=page.locator("textarea");
    await button("First contact").click();
    await brief.fill("First private note");
    await button("Generate").click();
    await page.getByText(/Draft · synthetic/).waitFor();
    await page.keyboard.press("Escape");
    await button("Second contact").click();
    assert.equal(await brief.inputValue(),"","Other contact's brief leaked");
    assert.equal(await page.getByText(/Draft · synthetic/).count(),0,"Stale draft");
    await brief.fill("Second note");
    await button("Generate").click();
    await page.getByText(/Draft · synthetic/).waitFor();
    assert.equal(calls.length,2);
    assert.equal(calls[1].context.contactName,"Second");
    assert.equal(calls[1].brief,"Second note");
    assert.ok(!JSON.stringify(calls[1]).includes("First"));
    console.log("PASS CRM contact switch, cleared brief and result, isolated request.");
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
