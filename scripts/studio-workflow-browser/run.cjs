const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),esbuild=require('esbuild');
(async()=>{const root=process.cwd(),out=process.env.STUDIO_SCREENSHOT_DIR || path.join(root,'docs/studio-workflows/screenshots');fs.mkdirSync(out,{recursive:true});
const bundle=await esbuild.build({entryPoints:['scripts/studio-workflow-browser/entry.jsx'],bundle:true,write:false,loader:{'.css':'empty'},jsx:'automatic',tsconfig:'tsconfig.json',alias:{'next/server':path.join(root,'scripts/contacts-browser/server.jsx'),'next/navigation':path.join(root,'scripts/campaign-reliability/stubs.jsx'),'@clerk/nextjs':path.join(root,'scripts/campaign-reliability/stubs.jsx'),'next/link':path.join(root,'scripts/contacts-browser/link.jsx'),'next/image':path.join(root,'scripts/contacts-browser/image.jsx')},define:{'process.env.NODE_ENV':'"development"'}});
const css=fs.readdirSync('.next/static/css').filter(n=>n.endsWith('.css')).map(n=>fs.readFileSync('.next/static/css/'+n,'utf8')).join('\n')+fs.readFileSync('components/newsletters/newsletter-workspace.css','utf8')+fs.readFileSync('components/campaigns/campaign-studio.css','utf8')+(process.env.STUDIO_TEST_FONT_CSS || '')+"@font-face{font-family:'Studio Icons';src:url('/studio-icons.ttf')}.material-symbols-outlined{font-family:'Studio Icons'!important;font-feature-settings:'liga'}";
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/test-font/') && process.env.STUDIO_TEST_FONT_DIR){const font=path.join(process.env.STUDIO_TEST_FONT_DIR,path.basename(u.pathname));if(fs.existsSync(font)){res.setHeader('Content-Type','font/woff2');return res.end(fs.readFileSync(font));}}if(u.pathname==='/studio-icons.ttf'){res.setHeader('Content-Type','font/ttf');return res.end(fs.readFileSync('/tmp/studio-icons.ttf'))}if(u.pathname==='/bundle.js'){res.setHeader('Content-Type','text/javascript');return res.end(bundle.outputFiles[0].text)}if(u.pathname==='/style.css'){res.setHeader('Content-Type','text/css');return res.end(css)}
const rel=u.pathname.startsWith('/_next/')?u.pathname.slice('/_next/'.length):u.pathname.slice(1);const base=u.pathname.startsWith('/_next/')?path.join(root,'.next'):path.join(root,'public');const p=path.resolve(base,rel);if(p.startsWith(base+path.sep)&&fs.existsSync(p)&&fs.statSync(p).isFile()){res.setHeader('Content-Type',/\.png$/.test(p)?'image/png':/\.woff2$/.test(p)?'font/woff2':'application/octet-stream');return res.end(fs.readFileSync(p))}
res.setHeader('Content-Type','text/html');res.end('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']}),page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());await page.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());page.setDefaultTimeout(15000);
try{
await page.goto(origin+'/dashboard');await page.getByRole('link',{name:/Create a Newsletter/}).click();await page.getByRole('heading',{name:'Stay meaningfully connected.'}).waitFor();assert.equal(await page.locator('.newsletter-grid article').count(),52);await page.screenshot({path:path.join(out,'newsletter-library-signature.png'),fullPage:true});await page.getByRole('link',{name:'Personalize this week’s newsletter'}).click();await page.getByRole('button',{name:/Save Draft/}).first().waitFor();await page.waitForFunction(()=>!document.querySelector('fieldset')?.disabled);assert(new URL(page.url()).pathname==='/dashboard/newsletters');await page.getByLabel('Newsletter name',{exact:true}).fill('Newsletter draft — SYNTHETIC ACCEPTANCE');await page.getByRole('button',{name:/Save Draft/}).first().click();await page.getByText('Draft saved to your workspace.',{exact:true}).waitFor();await page.screenshot({path:path.join(out,'newsletter-editor-saved.png'),fullPage:true});await page.reload();await page.getByLabel('Newsletter name',{exact:true}).waitFor();await page.waitForFunction(()=>document.querySelector('input[aria-label="Newsletter name"]')?.value==='Newsletter draft — SYNTHETIC ACCEPTANCE' || [...document.querySelectorAll('input')].some(e=>e.value==='Newsletter draft — SYNTHETIC ACCEPTANCE'));
await page.goto(origin+'/dashboard/newsletters');await page.getByRole('link',{name:'Newsletter draft — SYNTHETIC ACCEPTANCE',exact:true}).waitFor();
const id='00000000-0000-4000-8000-000000000101';for(const scenario of ['draft','active','paused']){await page.goto(origin+'/dashboard/campaigns/'+id+'?scenario='+scenario+'&palette=parisian');await page.getByRole('heading',{name:'SYNTHETIC Relationship Journey'}).waitFor();assert.equal(await page.getByRole('button',{name:'Run scheduler',exact:true}).count(),0);await page.screenshot({path:path.join(out,'campaign-'+scenario+'-parisian.png'),fullPage:true});}
await page.goto(origin+'/dashboard/campaigns/'+id+'?scenario=draft');await page.getByRole('heading',{name:'SYNTHETIC Relationship Journey'}).waitFor();for(const tab of ['Audience','Performance','Settings','Sequence']){await page.getByRole('tab',{name:tab,exact:true}).click();await page.screenshot({path:path.join(out,'campaign-'+tab.toLowerCase()+'.png'),fullPage:true});}
await page.getByRole('button',{name:'Launch Campaign',exact:true}).click();await page.getByRole('dialog').waitFor();await page.screenshot({path:path.join(out,'launch-1-audience.png'),fullPage:true});await page.getByRole('button',{name:'Review campaign',exact:true}).click();await page.getByText('SMS setup or carrier approval is pending.',{exact:true}).waitFor();await page.screenshot({path:path.join(out,'launch-2-review-blocked.png'),fullPage:true});await page.getByRole('button',{name:'Continue to confirmation'}).click();assert(await page.getByRole('dialog').getByRole('button',{name:'Launch Campaign',exact:true}).isDisabled());await page.screenshot({path:path.join(out,'launch-3-confirm-disabled.png'),fullPage:true});await page.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal((await page.evaluate(()=>window.__requests)).filter(r=>r.method==='PATCH'||r.path.endsWith('/send')||r.path.endsWith('/run-due')).length,0);
await page.getByRole('button',{name:'Preview Journey',exact:true}).click();
const preview=page.getByRole('dialog',{name:'Preview Journey'});
await preview.getByText('Hello {{first_name}}, thank you for connecting.').waitFor();
assert.equal(await preview.locator('ol > li').count(),3);
await page.keyboard.press('Escape');
assert.equal(await preview.count(),0);
const categories=[
  'Past Client Nurture','Buyer Journey','Seller Journey','Lead Reactivation','Referral Campaigns',
  'Commercial Real Estate','Luxury Real Estate','Open House Follow-Up','New Construction','Seasonal and Holiday Campaigns',
];
const palettes=['myari','parisian','modern-estate'];
const full=new Set([0,1,2,5]);
const heroSources=new Set();
const paletteColors=new Set();
for(const [index, collection] of categories.entries()){
  const slug=collection.toLowerCase().replaceAll(' ','-');
  await page.goto(origin+'/dashboard/campaigns/'+id+'?'+new URLSearchParams({collection,palette:palettes[index%3],workspaceBrand:'off'}));
  await page.getByRole('heading',{name:collection,exact:true}).waitFor();
  await page.waitForFunction(()=>document.querySelector('.campaign-studio')?.style.getPropertyValue('--workspace-primary'));
  paletteColors.add(await page.locator('.campaign-studio').evaluate(el=>el.style.getPropertyValue('--workspace-primary')));
  const hero=page.locator('.campaign-studio-hero img');
  const photo=page.locator('.campaign-editorial img');
  assert.notEqual(await hero.getAttribute('src'),await photo.getAttribute('src'));
  heroSources.add(await hero.getAttribute('src'));
  await photo.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>[...document.querySelectorAll('.campaign-studio img')].every(image=>image.complete && image.naturalWidth>0));
  await page.evaluate(()=>document.fonts.ready);
  await page.locator('.campaign-studio-hero').screenshot({path:path.join(out,'collection-'+slug+'-hero.png')});
  await page.locator('.campaign-editorial').screenshot({path:path.join(out,'collection-'+slug+'-editorial.png')});
  if(full.has(index)){
    assert.equal(await page.locator('.campaign-journey details[open]').count(),1);
    await page.screenshot({path:path.join(out,'desktop-'+slug+'.png'),fullPage:true});
  }
}
assert.equal(heroSources.size,categories.length);
assert.equal(paletteColors.size,palettes.length);
for(const width of [1280,1024,768,390,320]){
  await page.setViewportSize({width,height:900});
  await page.goto(origin+'/dashboard/campaigns/'+id+'?collection=Past+Client+Nurture&palette=modern-estate');
  const sequence=page.getByRole('tab',{name:'Sequence',exact:true});
  await sequence.focus();
  await page.keyboard.press('ArrowRight');
  await page.getByRole('tab',{name:'Audience',exact:true}).waitFor();
  assert.equal(await page.getByRole('tab',{name:'Audience',exact:true}).getAttribute('aria-selected'),'true');
  await page.keyboard.press('End');
  assert.equal(await page.getByRole('tab',{name:'Settings',exact:true}).getAttribute('aria-selected'),'true');
  await page.keyboard.press('Home');
  assert.equal(await sequence.getAttribute('aria-selected'),'true');
  assert.equal(await page.locator('.campaign-journey details[open]').count(),1);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(width===390||width===768) await page.screenshot({path:path.join(out,'past-client-'+width+'.png'),fullPage:true});
  assert.equal((await page.evaluate(()=>window.__requests)).filter(r=>r.method!=='GET').length,0);
}
await page.setViewportSize({width:390,height:844});await page.goto(origin+'/dashboard/campaigns/'+id);await page.getByRole('heading',{name:'SYNTHETIC Relationship Journey'}).waitFor();await page.screenshot({path:path.join(out,'campaign-mobile.png'),fullPage:true});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.goto(origin+'/dashboard/newsletters');await page.getByRole('heading',{name:'Stay meaningfully connected.'}).waitFor();await page.screenshot({path:path.join(out,'newsletter-mobile.png'),fullPage:true});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);console.log(JSON.stringify({result:'PASS',scope:'Actual React components; synthetic auth/API/local persistence, not hosted authenticated acceptance',checks:['Dashboard to library','52 editions','editor stays on newsletter route','save draft','refresh persistence','resume saved draft','draft/active/paused layout','four tabs','three-step blocked launch','cancellation','no mutation/send on launch preview','read-only journey preview','ten unique collection heroes','three subscriber palettes with shell branding off','keyboard tab selection','responsive and mobile overflow'],pageErrors:errors,screenshots:out}));
}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
