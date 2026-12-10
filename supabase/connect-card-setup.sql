begin;
create table public.cc_profiles (
 serial text primary key check(serial ~ '^CC-[0-9]{4,10}$'),
 owner_id uuid unique references auth.users on delete set null,
 name text not null default '' check(char_length(name)<=100),
 bio text not null default '' check(char_length(bio)<=240),
 whatsapp text not null default '' check(whatsapp='' or whatsapp ~ '^601[0-9]{8,9}$'),
 social_url text not null default '' check(char_length(social_url)<=250 and (social_url='' or social_url ~ '^https://')),
 published boolean not null default false,
 extra boolean not null default false,
 template text not null default 'general' check(template in ('direct','protection','property','investment','freelance','general'))
);
create table public.cc_offers (
 id uuid primary key default gen_random_uuid(),
 serial text not null references public.cc_profiles on delete cascade,
 title text not null check(char_length(title) between 1 and 100),
 description text not null default '' check(char_length(description)<=400),
 created_at timestamptz not null default now()
);
create table public.cc_leads (
 id uuid primary key default gen_random_uuid(),
 serial text not null references public.cc_profiles on delete cascade,
 offer_id uuid references public.cc_offers on delete set null,
 name text not null check(char_length(name) between 1 and 80),
 phone text not null check(phone ~ '^601[0-9]{8,9}$'),
 details text not null default '' check(char_length(details)<=400),
 status text not null default 'new' check(status in ('new','open','won','lost')),
 note text not null default '' check(char_length(note)<=500),
 last_followup timestamptz,
 next_followup timestamptz,
 created_at timestamptz not null default now()
);
create index on public.cc_offers(serial);
create index on public.cc_leads(serial);
alter table public.cc_profiles enable row level security;
alter table public.cc_offers enable row level security;
alter table public.cc_leads enable row level security;
revoke all on public.cc_profiles, public.cc_offers, public.cc_leads from anon, authenticated;
grant select(serial,name,bio,whatsapp,social_url,published,extra,template) on public.cc_profiles to anon;
grant select on public.cc_profiles to authenticated;
grant update(name,bio,whatsapp,social_url,published,template) on public.cc_profiles to authenticated;
grant select on public.cc_offers to anon, authenticated;
grant insert(serial,title,description), update(title,description), delete on public.cc_offers to authenticated;
grant insert(serial,offer_id,name,phone,details) on public.cc_leads to anon, authenticated;
grant select, delete on public.cc_leads to authenticated;
grant update(status,note,last_followup,next_followup) on public.cc_leads to authenticated;
create policy cc_profile_public on public.cc_profiles for select using(published and owner_id is not null);
create policy cc_profile_owner on public.cc_profiles for select to authenticated using(owner_id=(select auth.uid()));
create policy cc_profile_edit on public.cc_profiles for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy cc_offer_public on public.cc_offers for select using(exists(select 1 from public.cc_profiles p where p.serial=cc_offers.serial and p.published and p.extra));
create policy cc_offer_manage on public.cc_offers for all to authenticated
 using(exists(select 1 from public.cc_profiles p where p.serial=cc_offers.serial and p.owner_id=(select auth.uid()) and p.extra))
 with check(exists(select 1 from public.cc_profiles p where p.serial=cc_offers.serial and p.owner_id=(select auth.uid()) and p.extra));
create policy cc_lead_submit on public.cc_leads for insert to anon, authenticated with check(
 exists(select 1 from public.cc_profiles p where p.serial=cc_leads.serial and p.published and (cc_leads.offer_id is null or p.extra))
 and (offer_id is null or exists(select 1 from public.cc_offers o where o.id=cc_leads.offer_id and o.serial=cc_leads.serial))
 and (offer_id is not null or details=''));
create policy cc_lead_read on public.cc_leads for select to authenticated using(exists(select 1 from public.cc_profiles p where p.serial=cc_leads.serial and p.owner_id=(select auth.uid())));
create policy cc_lead_edit on public.cc_leads for update to authenticated
 using(exists(select 1 from public.cc_profiles p where p.serial=cc_leads.serial and p.owner_id=(select auth.uid()) and p.extra))
 with check(exists(select 1 from public.cc_profiles p where p.serial=cc_leads.serial and p.owner_id=(select auth.uid()) and p.extra));
create policy cc_lead_remove on public.cc_leads for delete to authenticated using(exists(select 1 from public.cc_profiles p where p.serial=cc_leads.serial and p.owner_id=(select auth.uid())));
commit;
