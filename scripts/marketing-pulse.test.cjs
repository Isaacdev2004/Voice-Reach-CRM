const assert = require('node:assert/strict');
const { fixture } = require('./campaign-audit/harness.cjs');
const m = fixture().load('lib/marketing/pulse');
const source=m.PULSE_SOURCES[0], now=Date.parse('2026-12-07T12:00:00Z');
const item=(url='https://www.federalreserve.gov/newsevents/pressreleases/test.htm?utm_source=test',date='Mon, 07 Dec 2026 10:00:00 GMT')=>`<item><title><![CDATA[<b>Synthetic</b> &amp; fixture]]></title><link>${url}</link><description><![CDATA[<img src=x onerror=alert(1)>Excerpt only.]]></description><pubDate>${date}</pubDate></item>`;
const feed=body=>`<rss><channel>${body}</channel></rss>`;
const parsed=m.parsePublisherFeed(feed(item()+item()),source,now);
assert.equal(parsed.length,1); assert.equal(parsed[0].title,'Synthetic & fixture'); assert.equal(parsed[0].summary,'Excerpt only.'); assert.equal(parsed[0].url,'https://www.federalreserve.gov/newsevents/pressreleases/test.htm'); assert.equal(parsed[0].coverage,'National'); assert.equal(parsed[0].publishedAt,'2026-12-07T10:00:00.000Z');
for(const url of ['http://www.federalreserve.gov/a','https://evil.test/a','https://www.federalreserve.gov.evil.test/a','https://user:pass@www.federalreserve.gov/a','https://www.federalreserve.gov:8443/a','javascript:alert(1)','https://127.0.0.1/'])assert.throws(()=>m.parsePublisherFeed(feed(item(url)),source,now));
for(const date of ['','not a date','Mon, 08 Dec 2030 10:00:00 GMT'])assert.throws(()=>m.parsePublisherFeed(feed(item(undefined,date)),source,now));
assert.throws(()=>m.parsePublisherFeed('<!DOCTYPE x [<!ENTITY a SYSTEM "file:///etc/passwd">]>'+feed(item()),source,now));
assert.throws(()=>m.parsePublisherFeed('x'.repeat(524289),source,now));
assert.throws(()=>m.parsePublisherFeed('<html>Error</html>',source,now));
const atom=`<feed><entry><title>Atom fixture</title><link href="https://www.federalreserve.gov/atom"/><published>2026-12-06T00:00:00Z</published><summary>Summary</summary></entry></feed>`;
assert.equal(m.parsePublisherFeed(atom,source,now)[0].title,'Atom fixture');assert.equal(m.parsePublisherFeed(atom,source,now)[0].dateKind,'published');assert.equal(m.parsePublisherFeed(atom.replaceAll('published','updated'),source,now)[0].dateKind,'updated');
assert.equal(m.plainText('x'.repeat(500)).length,240);
console.log('Marketing Pulse: Parser, date, sanitization, deduplication and source-isolation checks PASS (synthetic fixtures; no live fetch).');
const fs=require('node:fs'),ts=require('typescript'),path=require('node:path');
function route(file,mocks){const code=ts.transpileModule(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;const targetModule={exports:{}};new Function('require','module','exports',code)(name=>{if(name in mocks)return mocks[name];if(name==='node:crypto')return require(name);throw Error('Unexpected boundary '+name)},targetModule,targetModule.exports);return targetModule.exports;}
(async()=>{
 let signedIn=false, reads=0, invalidations=0;
 const api={apiOk:body=>({status:200,body}),apiError:(error,init)=>({status:init?.status??500,body:{error}}),withApiHandler:handler=>handler};
 const auth={requireUserId:async()=>{if(!signedIn)throw Error('unauthorized');return 'synthetic-owner';}};
 const server={PULSE_CACHE_TAG:'synthetic-tag',readMarketingPulse:async()=>{reads++;return {stories:[],retrievedAt:null};}};
 const main=route('app/api/marketing/pulse/route.ts',{'@/lib/api-response':api,'@/lib/auth':auth,'@/lib/marketing/pulse-server':server});
 await assert.rejects(main.GET(),/unauthorized/);assert.equal(reads,0);
 signedIn=true;delete process.env.MARKETING_PULSE_ENABLED;assert.equal((await main.GET()).body.enabled,false);assert.equal(reads,0);
 process.env.MARKETING_PULSE_ENABLED='true';assert.equal((await main.GET()).body.enabled,true);assert.equal(reads,1);
 const cron=route('app/api/marketing/pulse/refresh/route.ts',{'@/lib/api-response':api,'@/lib/marketing/pulse-server':server,'next/cache':{revalidateTag:()=>invalidations++}});
 const req=token=>new Request('https://synthetic.test/api/marketing/pulse/refresh',{headers:token?{authorization:token}:{}});
 delete process.env.CRON_SECRET;assert.equal((await cron.GET(req())).status,401);
 process.env.CRON_SECRET='synthetic-cron-only';assert.equal((await cron.GET(req('Bearer wrong'))).status,401);assert.equal(invalidations,0);
 delete process.env.MARKETING_PULSE_ENABLED;assert.equal((await cron.GET(req('Bearer synthetic-cron-only'))).body.enabled,false);assert.equal(invalidations,0);
 process.env.MARKETING_PULSE_ENABLED='true';assert.equal((await cron.GET(req('Bearer synthetic-cron-only'))).body.enabled,false);assert.equal(invalidations,0);process.env.MARKETING_PULSE_ZERO_COST_VERIFIED='true';assert.equal((await cron.GET(req('Bearer synthetic-cron-only'))).body.status,'refresh_requested');assert.equal(invalidations,1);delete process.env.MARKETING_PULSE_ZERO_COST_VERIFIED;
 delete process.env.CRON_SECRET;delete process.env.MARKETING_PULSE_ENABLED;
 const cacheModule=route('lib/marketing/pulse-server.ts',{'server-only':{},'next/cache':{unstable_cache:fn=>fn},'./pulse':m});
 let outbound=0;const originalFetch=global.fetch;global.fetch=async()=>{outbound++;throw Error('External requests forbidden in this fixture');};
 try { const blocked=await cacheModule.readMarketingPulse();assert.equal(blocked.budgetBlocked,true);assert.equal(outbound,0); } finally {global.fetch=originalFetch;}

 console.log('Marketing Pulse authenticated/disabled/cron-denial and refresh-request boundaries PASS (synthetic only).');
})().catch(error=>{console.error(error);process.exitCode=1;});
function editorialLoad(file) {
 const absolute=path.join(__dirname,'..',file+'.ts');
 const exportsModule={exports:{}};
 const code=ts.transpileModule(fs.readFileSync(absolute,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 new Function('require','module','exports',code)(name=>{
  if(name.endsWith('.json'))return JSON.parse(fs.readFileSync(path.resolve(path.dirname(absolute),name),'utf8'));
  if(name.startsWith('./'))return editorialLoad(path.relative(path.join(__dirname,'..'),path.resolve(path.dirname(absolute),name)));
  throw Error('Unexpected editorial boundary '+name);
 },exportsModule,exportsModule.exports);
 return exportsModule.exports;
}
const library=editorialLoad('lib/marketing/editorial/library');
const newsletter=editorialLoad('lib/marketing/editorial/newsletter');
assert.equal(library.DAILY_TIPS.length,365);assert.equal(library.SOCIAL_IDEAS.length,365);assert.equal(library.WEEKLY_NEWSLETTERS.length,52);assert.equal(library.CONVERSION_STRATEGIES.length,52);assert.equal(library.PAST_CLIENT_IDEAS.length,52);assert.equal(library.PRODUCTIVITY_IDEAS.length,52);
for(const group of [library.DAILY_TIPS,library.SOCIAL_IDEAS,library.WEEKLY_NEWSLETTERS,library.CONVERSION_STRATEGIES,library.PAST_CLIENT_IDEAS,library.PRODUCTIVITY_IDEAS]){assert.equal(new Set(group.map(item=>item.id)).size,group.length);assert.equal(new Set(group.map(item=>item.body)).size,group.length);assert(group.every(item=>item.body.trim().length>0&&!/TODO|lorem ipsum/i.test(item.body)));}
const yearTips=new Set(),yearWeeks=new Set();for(let day=0;day<365;day++){const date=new Date(Date.UTC(2027,0,1+day,17));const edition=library.editorialEdition(date);yearTips.add(edition.tip.id);yearWeeks.add(edition.newsletter.id);assert(edition.seasonal[0]);assert.equal(edition.kind,'Evergreen education');}assert.equal(yearTips.size,365);assert.equal(yearWeeks.size,52);
assert.equal(library.editorialEdition(new Date('2026-12-08T03:00:00Z')).date,'2026-12-07');assert.equal(library.editorialEdition(new Date('2026-12-08T05:00:00Z')).date,'2026-12-08');assert.equal(library.editorialEdition(new Date('2028-03-01T17:00:00Z')).tip.id,library.editorialEdition(new Date('2027-03-01T17:00:00Z')).tip.id);assert.throws(()=>library.editorialEdition(new Date('invalid')));
const calendar=editorialLoad('lib/marketing/editorial/calendar');assert.equal(calendar.SEASONAL_CAMPAIGNS.length,12);assert.equal(calendar.holidayIdeas(2026).find(h=>h.name==='Thanksgiving').date,'2026-11-26');assert.equal(calendar.holidayIdeas(2027).find(h=>h.name==='Memorial Day').date,'2027-05-31');assert.equal(calendar.holidayIdeas(2027).find(h=>h.name==='Labor Day').date,'2027-09-06');
let seq=0;const draft=newsletter.newsletterCampaign('weekly-01',()=>`synthetic-${++seq}`);assert.equal(draft.steps.length,1);assert.equal(draft.steps[0].type,'email');assert.equal(draft.steps[0].status,'draft');assert.equal(draft.stats.reach,0);assert.equal(draft.steps[0].description.includes('{{sender_signature}}'),false);assert(draft.steps[0].description.includes('{{agent_email}}'));assert.equal(newsletter.newsletterCampaign('https://evil.test',()=>{throw Error('must not run')}),null);
console.log('Preloaded editorial: counts, unique text, 365-day/52-week rotation, time zones, leap year, seasonal/holiday dates and draft-only newsletter mapping PASS; no provider calls.');
