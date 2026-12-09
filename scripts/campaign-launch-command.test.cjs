const assert = require('node:assert/strict');
const { fixture } = require('./campaign-audit/harness.cjs');
function setup() {
 const f=fixture();f.seed();f.tables.campaigns[0].updated_at='2026-12-09T12:00:00Z';
 f.stubs['@/lib/billing/live-outbound']={isLiveOutboundAllowed:()=>true,isLiveCampaignProvider:p=>!!p&&p!=='mock',liveOutboundBlockedMessage:()=> 'Paused'};
 f.stubs['@/lib/campaigns/launch-review']={reviewCampaignLaunch:async()=>({campaign:structuredClone(f.tables.campaigns[0]),token:'a'.repeat(64),ready:true,issues:[],channels:['email'],updatedAt:f.tables.campaigns[0].updated_at})};
 f.stubs['@/lib/campaigns/enroll']={rebuildScheduledStepRuns:async()=>f.calls.push({schedule:true})};
 const api=f.load('app/api/campaigns/[campaignId]/route');
 const patch=body=>api.PATCH(new Request('https://example.test/api/campaigns/'+f.id(1),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),{params:Promise.resolve({campaignId:f.id(1)})});
 const get=()=>api.GET(new Request('https://example.test/api/campaigns/'+f.id(1)),{params:Promise.resolve({campaignId:f.id(1)})});
 return {...f,patch,get};
}
(async()=>{
 const access=fixture().load('lib/campaigns/diagnostics-access').campaignDiagnosticsAllowed;
 assert.equal(access('subscriber',{}),false);
 assert.equal(access('staff',{CAMPAIGN_DIAGNOSTICS_OWNER_IDS:'staff'}),true);
 assert.equal(access('subscriber',{CAMPAIGN_DIAGNOSTICS_OWNER_IDS:'staff'}),false);
 const internal=setup();internal.stubs['@/lib/campaigns/diagnostics-access'].campaignDiagnosticsAllowed=()=>false;
 const ordinaryDetail=await internal.get();
 assert.equal(ordinaryDetail.status,200);
 assert.equal(Object.hasOwn(await ordinaryDetail.json(),'diagnostics'),false,'Ordinary subscriber response must omit technical diagnostics');
 const staffDetail=await setup().get();
 assert.equal(staffDetail.status,200);
 assert.equal(Object.hasOwn(await staffDetail.json(),'diagnostics'),true,'Authorized internal diagnostics remain available');
 for(const file of ['run-due','test-run']) {
   const route=internal.load(`app/api/campaigns/[campaignId]/${file}/route`);
   const response=await route.POST(new Request('https://example.test/test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'mock',contactIds:[internal.id(2)]})}),{params:Promise.resolve({campaignId:internal.id(1)})});
   assert.equal(response.status,403);
 }
 const f=setup();
 assert.equal((await f.patch({liveLaunched:true})).status,409);
 assert.equal((await f.patch({liveLaunched:true,launchReviewToken:'b'.repeat(64)})).status,409);
 assert.equal(f.tables.campaigns[0].live_launched,false);
 const request={liveLaunched:true,launchReviewToken:'a'.repeat(64)};
 assert.equal((await f.patch(request)).status,200);
 assert.equal(f.tables.campaigns[0].live_launched,true);
 const schedules=f.calls.filter(c=>c.schedule).length;
 assert.equal((await f.patch(request)).status,200);
 assert.equal(f.calls.filter(c=>c.schedule).length,schedules,'Repeat launch must not schedule again');
 assert.equal((await f.patch({liveLaunched:false})).status,200);
 assert.equal(f.tables.campaigns[0].live_launched,false);
 const race=setup();
 const concurrent=await Promise.all([race.patch(request),race.patch(request)]);
 assert(concurrent.every(r=>[200,409].includes(r.status)));
 assert.equal(race.calls.filter(c=>c.audit?.action==='CAMPAIGN_LAUNCHED').length,1,'Concurrent requests must transition campaign once');
 assert.equal(race.payloads.length,0);
 const denied=setup();denied.actor('other-owner');
 // Actual owner-filtered update never changes the first tenant's campaign.
 const response=await denied.patch({liveLaunched:false});
 assert.notEqual(response.status,200);
 assert.equal(denied.tables.campaigns[0].live_launched,false);
 const paused=setup();paused.stubs['@/lib/billing/live-outbound'].isLiveOutboundAllowed=()=>false;
 assert.equal((await paused.patch(request)).status,403);
 assert.equal(paused.tables.campaigns[0].live_launched,false);
 assert.equal(f.payloads.length,0);
 console.log('PASS: actual PATCH requires reviewed token, rejects changed review, repeat launch is idempotent, pause preserves records, wrong owner denied and platform pause enforced. Synthetic database only; zero provider requests.');
})().catch(e=>{console.error(e);process.exitCode=1});
