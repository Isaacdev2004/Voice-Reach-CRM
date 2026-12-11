-- Proposed owner-only toll-free compatibility. No Production execution authorized.
-- Existing A2P rows retain their default kind and approval requirements. No consent is promoted.
begin;
alter table public.isv_sms_assignments add column registration_kind text not null default 'a2p_10dlc';
alter table public.isv_sms_assignments add column tollfree_verification_sid text;
alter table public.isv_sms_assignments add constraint isv_registration_kind_check check (
 (registration_kind='a2p_10dlc' and tollfree_verification_sid is null) or
 (registration_kind='toll_free' and owner_id='user_3K3RSKGuUrGj35waMWovWke7S9K' and from_number='+18339977884'
  and tollfree_verification_sid is not null and tollfree_verification_sid='HH778d7e5e2b869c6212035c6ac543808c' and approved_purpose='service' and brand_sid is null and campaign_sid is null));
alter table public.isv_sms_assignments drop constraint isv_sms_assignments_check;
alter table public.isv_sms_assignments add constraint isv_sms_assignments_check check (
 registration_status <> 'approved' or
 (verification_source='twilio_api' and verified_at is not null and provider_evidence_reference is not null and
 ((registration_kind='a2p_10dlc' and brand_sid is not null and campaign_sid is not null and messaging_service_sid is not null) or
  (registration_kind='toll_free' and phone_sid is not null))));
alter table public.isv_sms_consent add column tollfree_verification_sid text;
alter table public.isv_sms_consent alter column campaign_sid drop not null;
alter table public.isv_sms_consent add constraint isv_consent_registration_reference_check check (
 (campaign_sid is not null and tollfree_verification_sid is null) or
 (campaign_sid is null and tollfree_verification_sid is not null and tollfree_verification_sid='HH778d7e5e2b869c6212035c6ac543808c' and owner_id='user_3K3RSKGuUrGj35waMWovWke7S9K' and purpose='service'));
create index isv_tollfree_consent_lookup on public.isv_sms_consent(owner_id,business_id,contact_id,tollfree_verification_sid,phone,captured_at desc) where tollfree_verification_sid is not null;

-- Service-role only. Seed only with independently verified pricing, routing and
-- opening exposure. No policy, sender, budget or consent is installed by this SQL.
create table public.customer_care_sms_policy (
 owner_id text primary key check(owner_id='user_3K3RSKGuUrGj35waMWovWke7S9K'),
 assignment_id uuid not null,
 account_sid text not null check(account_sid ~ '^AC[0-9a-fA-F]{32}$'),
 phone_sid text not null check(phone_sid ~ '^PN[0-9a-fA-F]{32}$'),
 service_sid text not null check(service_sid ~ '^MG[0-9a-fA-F]{32}$'),
 enabled boolean not null default false,
 expires_at timestamptz not null,
 evidence_reference text not null check(length(trim(evidence_reference))>0),
 cents_cap integer not null check(cents_cap between 1 and 10000),
 opening_micros bigint not null check(opening_micros>=0),
 opening_month date not null,
 segment_micros integer not null check(segment_micros>0),
 foreign key(owner_id,assignment_id) references public.isv_sms_assignments(owner_id,id)
);

create table public.customer_care_sms_messages (
 owner_id text not null,
 operation_key text not null,
 body text not null check(length(body) between 1 and 480),
 reserved_micros bigint not null check(reserved_micros>0),
 created_at timestamptz not null default now(),
 primary key(owner_id,operation_key),
 foreign key(owner_id,operation_key) references public.isv_sms_dispatches(owner_id,operation_key)
);
create table public.customer_care_sms_reads (
 owner_id text not null,
 contact_id uuid not null references public.contacts(id) on delete cascade,
 account_sid text not null,
 message_sid text not null,
 primary key(owner_id,contact_id,account_sid,message_sid),
 foreign key(account_sid,message_sid) references public.isv_inbound_messages(account_sid,message_sid)
);
alter table public.customer_care_sms_policy enable row level security;
alter table public.customer_care_sms_messages enable row level security;
alter table public.customer_care_sms_reads enable row level security;
revoke all on public.customer_care_sms_policy,public.customer_care_sms_messages,public.customer_care_sms_reads from public,anon,authenticated;
grant select on public.customer_care_sms_policy to service_role;
grant select,insert on public.customer_care_sms_messages,public.customer_care_sms_reads to service_role;

create function public.customer_care_sms_reserve(
 p_owner text,p_assignment uuid,p_contact uuid,p_phone text,p_key text,p_hash text,
 p_body text,p_segments int,p_account text,p_phone_sid text,p_service text
) returns boolean language plpgsql security invoker set search_path=public,pg_temp as $$
declare a public.isv_sms_assignments; policy public.customer_care_sms_policy;
 consent public.isv_sms_consent; month_start timestamptz; spent bigint; amount bigint;
begin
 if p_owner is distinct from 'user_3K3RSKGuUrGj35waMWovWke7S9K'
  or p_phone is null or p_phone !~ '^\+1[0-9]{10}$' or p_key is null or p_key !~ '^care:[a-f0-9]{64}$'
  or p_segments is null or p_segments not between 1 and 3 then return false; end if;
 select * into a from public.isv_sms_assignments where owner_id=p_owner and id=p_assignment and active;
 if not found then return false; end if;
 -- Match the inbound STOP lock. The workspace lock serializes all spending.
 perform pg_advisory_xact_lock(hashtextextended(p_owner||':'||a.business_id||':'||p_phone,0));
 perform pg_advisory_xact_lock(hashtextextended('customer-care-budget:'||p_owner,0));
 select * into a from public.isv_sms_assignments where owner_id=p_owner and id=p_assignment and active for share;
 if not found or a.from_number is distinct from '+18339977884' or a.registration_kind is distinct from 'toll_free'
  or a.approved_purpose is distinct from 'service' or not a.messaging_enabled or a.registration_status <> 'approved'
  or a.verification_source <> 'twilio_api' or not a.number_associated or a.verified_at is null
  or a.verified_at not between now()-interval '24 hours' and now()
  or a.account_sid is distinct from p_account or a.phone_sid is distinct from p_phone_sid
  or a.messaging_service_sid is distinct from p_service then return false; end if;
 select * into policy from public.customer_care_sms_policy where owner_id=p_owner and assignment_id=a.id;
 month_start := date_trunc('month',now() at time zone 'UTC') at time zone 'UTC';
 if not found or not policy.enabled or policy.expires_at<=now()
  or policy.opening_month<>(month_start at time zone 'UTC')::date
  or policy.account_sid is distinct from a.account_sid or policy.phone_sid is distinct from a.phone_sid
  or policy.service_sid is distinct from a.messaging_service_sid then return false; end if;
 if not exists(select 1 from public.isv_sending_businesses where owner_id=p_owner and id=a.business_id and verified_at is not null)
  or not exists(select 1 from public.contacts where id=p_contact and owner_id=p_owner
    and (case when length(regexp_replace(phone,'[^0-9]','','g'))=10 then '1'||regexp_replace(phone,'[^0-9]','','g') else regexp_replace(phone,'[^0-9]','','g') end)=substring(p_phone from 2)
    and not coalesce(dnc,false) and not coalesce(opt_out_requested,false))
  or exists(select 1 from public.isv_sms_suppressions where owner_id=p_owner and business_id=a.business_id and phone=p_phone)
  or exists(select 1 from public.communication_suppressions where owner_id=p_owner and phone=p_phone and channel='sms') then return false; end if;
 select * into consent from public.isv_sms_consent
  where owner_id=p_owner and business_id=a.business_id and contact_id=p_contact and phone=p_phone
    and tollfree_verification_sid=a.tollfree_verification_sid and purpose='service'
  order by captured_at desc,created_at desc limit 1;
 if not found or consent.status <> 'granted' or consent.captured_at > now()
  or length(trim(consent.proof_reference))=0 or length(trim(consent.disclosure_version))=0
  or consent.source is distinct from 'verified_customer_care_confirmation' then return false; end if;
 if exists(select 1 from public.audit_logs where owner_id=p_owner and action='OWNER_SMS_CONSENT_REVIEWED'
    and metadata->>'phone'=p_phone and metadata->>'decision' in ('reject','revoke')
    and created_at>=consent.captured_at) then return false; end if;
 if exists(select 1 from public.isv_sms_dispatches d where d.owner_id=p_owner and d.assignment_id=a.id
   and d.phone=p_phone and d.state in ('dispatching','unknown')) then return false; end if;
 select coalesce(sum(m.reserved_micros),0) into spent from public.customer_care_sms_messages m
  join public.isv_sms_dispatches d using(owner_id,operation_key)
  where m.owner_id=p_owner and (m.created_at>=month_start or d.state in ('dispatching','unknown'));
 amount := policy.segment_micros::bigint*p_segments;
 if policy.opening_micros+spent+amount>policy.cents_cap::bigint*10000 then return false; end if;
 insert into public.isv_sms_dispatches(owner_id,operation_key,assignment_id,contact_id,phone,payload_hash,state)
 values(p_owner,p_key,a.id,p_contact,p_phone,p_hash,'dispatching') on conflict do nothing;
 if not found then return false; end if;
 insert into public.customer_care_sms_messages(owner_id,operation_key,body,reserved_micros)
 values(p_owner,p_key,p_body,amount);
 insert into public.isv_sms_audit(owner_id,assignment_id,event,reference) values(p_owner,a.id,'CUSTOMER_CARE_RESERVED',p_key);
 return true;
end $$;
revoke all on function public.customer_care_sms_reserve(text,uuid,uuid,text,text,text,text,int,text,text,text) from public,anon,authenticated;
grant execute on function public.customer_care_sms_reserve(text,uuid,uuid,text,text,text,text,int,text,text,text) to service_role;
commit;
