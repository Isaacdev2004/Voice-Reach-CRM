const assert = require('node:assert/strict');
const { fixture } = require('./campaign-audit/harness.cjs');
function setup() {
  const f = fixture(); f.seed();
  f.tables.campaigns[0].updated_at = '2026-12-09T12:00:00Z';
  f.tables.consent_records.push(...structuredClone(f.contact.consent_records));
  f.stubs['@/lib/billing/live-outbound'] = { isLiveOutboundAllowed: () => true, isLiveCampaignProvider: p => !!p && p !== 'mock', liveOutboundBlockedMessage: () => 'Paused' };
  f.stubs['@/lib/messaging/owner-sms/store'] = { ownerSmsConsentIssue: async () => null };
  return f;
}
(async () => {
  const f = setup(), actualReview = f.load('lib/campaigns/launch-review').reviewCampaignLaunch;
  const review = (owner,id) => actualReview(owner,id,{CAMPAIGN_GUIDED_LAUNCH_ENABLED:'true'});
  assert.equal((await actualReview(f.owner,f.id(1),{})).ready,false,'Missing guided-launch release flag must fail closed');
  const before = JSON.stringify(f.tables);
  const first = await review(f.owner, f.id(1));
  assert.equal(first.ready, true, JSON.stringify(first.issues));
  assert.equal(first.eligibleCount, 1); assert.equal(first.channels[0], 'email');
  assert.equal(JSON.stringify(f.tables), before, 'Review must not mutate any data');
  await assert.rejects(() => review('other-owner', f.id(1)));
  f.tables.contacts[0].email='updated@example.test';
  assert.notEqual((await review(f.owner, f.id(1))).token, first.token, 'Changed destination requires review');
  f.tables.contacts[0].email='jordan@example.test';
  f.tables.campaign_steps[0].description += ' changed';
  assert.notEqual((await review(f.owner, f.id(1))).token, first.token);
  f.tables.contacts[0].dnc = true;
  assert.equal((await review(f.owner, f.id(1))).ready, false);
  f.tables.contacts[0].dnc = false;
  f.tables.campaign_steps[0].type = 'sms';
  f.tables.isv_sms_assignments = []; f.tables.isv_sms_consent = []; f.tables.communication_suppressions = [];
  assert((await review(f.owner, f.id(1))).issues.some(i => i.includes('carrier approval')));
  f.tables.campaign_steps[0].type = 'voicemail'; f.tables.campaigns[0].voice_asset_id = null;
  assert((await review(f.owner, f.id(1))).issues.some(i => i.includes('recording required')));
  f.tables.campaign_recipients = [];
  assert.equal((await review(f.owner, f.id(1))).ready, false);
  assert.equal(f.payloads.length, 0);
  const paged = setup();
  for(let i=0;i<1001;i++) {
    const cid=paged.id(10000+i);
    paged.tables.contacts.push({...structuredClone(paged.contact),id:cid});
    paged.tables.consent_records.push({...structuredClone(paged.contact.consent_records[0]),id:paged.id(20000+i),contact_id:cid});
    paged.tables.campaign_recipients.push({id:paged.id(30000+i),owner_id:paged.owner,campaign_id:paged.id(1),contact_id:cid,eligibility_status:'eligible',delivery_status:'not_sent',created_at:'2026-01-01T12:00:00Z'});
  }
  const large=await paged.load('lib/campaigns/launch-review').reviewCampaignLaunch(paged.owner,paged.id(1),{CAMPAIGN_GUIDED_LAUNCH_ENABLED:'true'});
  assert.equal(large.eligibleCount,1002); assert.equal(large.ready,true,JSON.stringify(large.issues));
  const paused = setup(); paused.stubs['@/lib/billing/live-outbound'].isLiveOutboundAllowed = () => false;
  assert.equal((await paused.load('lib/campaigns/launch-review').reviewCampaignLaunch(paused.owner, paused.id(1))).ready, false);
  console.log('PASS: actual read-only launch review, tenant denial, changed-review tokens, consent/DNC, SMS hold, recording hold, empty audience and platform pause; zero provider calls.');
})().catch(e => { console.error(e); process.exitCode = 1; });
