/* Actual Marketing Pulse and Brand Kit context, synthetic auth/analytics. Never calls a provider. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),esbuild=require('esbuild'),postcss=require('postcss'),tailwind=require('@tailwindcss/postcss');
const {chromium}=require('playwright');
(async()=>{
 const root=path.resolve(__dirname,'..'),adapters=path.join(__dirname,'contacts-browser');
 const build=await esbuild.build({stdin:{contents:'import React from "react";import {createRoot} from "react-dom/client";import {MarketingPulse} from "./components/crm/marketing-pulse";import {WorkspaceBrandProvider} from "./components/branding/workspace-brand-provider";createRoot(document.getElementById("root")).render(<WorkspaceBrandProvider><MarketingPulse/></WorkspaceBrandProvider>);',resolveDir:root,loader:'jsx'},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},tsconfig:path.join(root,'tsconfig.json'),define:{'process.env.NODE_ENV':'"development"','process.env.NEXT_PUBLIC_MARKETING_PULSE_EXTERNAL_REFRESH_ENABLED':'"false"'},alias:{'next/link':path.join(adapters,'link.jsx'),'next/image':path.join(adapters,'image.jsx'),'next/navigation':path.join(adapters,'stubs.jsx'),'@clerk/nextjs':path.join(adapters,'stubs.jsx')}});
 const css='@font-face{font-family:"Material Symbols Outlined";src:url(/qa-icons.ttf)}.material-symbols-outlined{font-family:"Material Symbols Outlined"}'+(await postcss([tailwind()]).process(fs.readFileSync(path.join(root,'app/globals.css'),'utf8'),{from:path.join(root,'app/globals.css')})).css+fs.readFileSync(path.join(root,'components/branding/workspace-branding.css'),'utf8');
 const server=http.createServer((req,res)=>{if(req.url==='/qa-icons.ttf'){res.setHeader('content-type','font/ttf');return res.end(fs.readFileSync('/tmp/myari-dashboard-icons.ttf'));}if(req.url==='/app.js'){res.setHeader('content-type','text/javascript');return res.end(build.outputFiles[0].text);}if(req.url==='/app.css'){res.setHeader('content-type','text/css');return res.end(css);}if(req.url.startsWith('/brand/')){const file=path.resolve(root,'public','.'+req.url);if(file.startsWith(path.join(root,'public')+path.sep)&&fs.existsSync(file))return res.end(fs.readFileSync(file));res.statusCode=404;return res.end();}res.setHeader('content-type','text/html');res.end('<!doctype html><html lang="en"><head><title>Synthetic Marketing Pulse review</title><link rel="stylesheet" href="/app.css"></head><body><main style="max-width:850px;margin:20px auto;padding:12px"><div id="root"></div></main><script src="/app.js"></script></body></html>');});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const output=path.join(root,'docs/marketing-pulse/screenshots');fs.mkdirSync(output,{recursive:true});
 try{for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}}),external=[],writes=[],errors=[],apiCalls=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{const req=route.request(),u=new URL(req.url());if(u.origin!==`http://127.0.0.1:${server.address().port}`){external.push(u.hostname);return route.abort();}if(!u.pathname.startsWith('/api/'))return route.continue();apiCalls.push(u.pathname);if(req.method()!=='GET'){writes.push(u.pathname);return route.fulfill({status:503,json:{success:false}});}if(u.pathname==='/api/analytics')return route.fulfill({json:{fromLiveData:false,kpis:[]}});if(u.pathname==='/api/settings/workspace-branding')return route.fulfill({json:{success:true,ownerId:'owner_a',enabled:true,colors:{primaryColor:'#905568',secondaryColor:'#F9F5F4',accentColor:'#B87985'},businessName:'SYNTHETIC Example Realty',logoUrl:''}});return route.fulfill({status:500,json:{success:false}});});
  await page.goto(`http://127.0.0.1:${server.address().port}/dashboard`);
  await page.getByText('Evergreen education',{exact:false}).first().waitFor();
  assert.equal(await page.getByRole('heading',{name:'Marketing Pulse',exact:true}).count(),1);
  await page.getByRole('button',{name:'Ideas & drafts'}).click();
  const dialog=page.getByRole('dialog');await dialog.waitFor();
  assert.equal(await dialog.getByText('SYNTHETIC Example Realty',{exact:true}).count(),1);
  const choose=dialog.getByRole('combobox');assert.equal(await choose.locator('option').count(),52);await choose.selectOption('weekly-52');
  assert.match(await dialog.getByRole('link',{name:'Personalize newsletter draft'}).getAttribute('href'),/newsletter=weekly-52/);
  await dialog.getByLabel('Preview an edition').fill('2027-11-25');
  await dialog.getByText('Thanksgiving · 2027-11-25',{exact:false}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.addScriptTag({path:require.resolve('axe-core')});
  const violations=await page.evaluate(async()=> (await window.axe.run(document.querySelector('[role="dialog"]'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));
  assert.deepEqual(violations,[]);await page.screenshot({path:path.join(output,`editorial-${width}.png`),fullPage:true});
  await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  assert.equal(apiCalls.includes('/api/marketing/pulse'),false);assert.deepEqual(writes,[]);assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  await page.close();
 }}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
 console.log('PASS actual Marketing Pulse: desktop/mobile, 52 templates, date/holiday selection, Brand Kit identity, drawer keyboard access, WCAG, zero new news calls, zero provider calls and zero writes. Synthetic browser acceptance only.');
})().catch(error=>{console.error(error);process.exitCode=1;});
