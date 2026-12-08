-- =====================================================================
-- NABA — Supabase Complete Schema
-- Project Ref: qaxozohjsbezanbazrhz
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/sql
-- =====================================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. EVENTS TABLE
create table if not exists public.events (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  date text,
  end_date text,
  location text,
  category text default 'Community',
  description text,
  link text,
  image_url text,
  image_alt text,
  video_url text,
  status text default 'published',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.events add column if not exists end_date text;
alter table public.events add column if not exists video_url text;

-- 2. NEWS TABLE
create table if not exists public.news (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  tag text default 'News',
  excerpt text,
  body text,
  image_url text,
  image_alt text,
  status text default 'published',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. GALLERY TABLE
create table if not exists public.gallery (
  id uuid primary key default uuid_generate_v4(),
  caption text not null,
  category text default 'Community',
  image_url text not null,
  image_alt text,
  status text default 'published',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. MEMBERS (DIRECTORY) TABLE
create table if not exists public.members (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  category text default 'Community',
  location text,
  phone text,
  email text,
  website text,
  description text,
  image_url text,
  image_alt text,
  status text default 'published',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. YOUTH HUB TABLE
create table if not exists public.youth_hub_entries (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  category text default 'Mentorship',
  eligibility text,
  deadline text,
  description text,
  link text,
  status text default 'published',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. VOLUNTEER APPLICATIONS TABLE
create table if not exists public.volunteer_applications (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  email text not null,
  phone text,
  interest text,
  availability text,
  message text,
  role_type text,
  age smallint,
  guardian_consent boolean not null default false,
  guardian_contact text,
  support_area text,
  about text,
  status text default 'new',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 7. PARTNER ENQUIRIES TABLE
create table if not exists public.partner_enquiries (
  id uuid primary key default uuid_generate_v4(),
  company text,
  name text not null,
  email text not null,
  phone text,
  type text,
  message text,
  status text default 'new',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 8. CONTACT MESSAGES TABLE
create table if not exists public.contact_messages (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  email text not null,
  phone text,
  subject text,
  message text,
  status text default 'new',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 9. NEWSLETTER SIGNUPS TABLE
create table if not exists public.newsletter_signups (
  id uuid primary key default uuid_generate_v4(),
  email text not null unique,
  consent boolean not null default false,
  consent_at timestamp with time zone,
  consent_source text,
  status text default 'subscribed',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.volunteer_applications add column if not exists role_type text;
alter table public.volunteer_applications add column if not exists age smallint;
alter table public.volunteer_applications add column if not exists guardian_consent boolean not null default false;
alter table public.volunteer_applications add column if not exists guardian_contact text;
alter table public.volunteer_applications add column if not exists support_area text;
alter table public.volunteer_applications add column if not exists about text;
alter table public.partner_enquiries add column if not exists type text;
alter table public.newsletter_signups add column if not exists consent boolean not null default false;
alter table public.newsletter_signups add column if not exists consent_at timestamp with time zone;
alter table public.newsletter_signups add column if not exists consent_source text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'volunteer_applications_valid_age'
      and conrelid = 'public.volunteer_applications'::regclass
  ) then
    alter table public.volunteer_applications
      add constraint volunteer_applications_valid_age
      check (age is null or age between 13 and 25);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'volunteer_applications_youth_consent'
      and conrelid = 'public.volunteer_applications'::regclass
  ) then
    alter table public.volunteer_applications
      add constraint volunteer_applications_youth_consent
      check (
        role_type is distinct from 'Youth Mentee'
        or (
          age is not null
          and (age >= 16 or (guardian_consent and nullif(btrim(guardian_contact), '') is not null))
        )
      );
  end if;
end $$;

-- Ensure columns exist on pre-existing tables before creating RLS policies or running seed_data.sql
alter table public.events add column if not exists date text;
alter table public.events add column if not exists end_date text;
alter table public.events add column if not exists location text;
alter table public.events add column if not exists category text default 'Community';
alter table public.events add column if not exists description text;
alter table public.events add column if not exists link text;
alter table public.events add column if not exists image_url text;
alter table public.events add column if not exists image_alt text;
alter table public.events add column if not exists status text default 'published';

alter table public.news add column if not exists tag text default 'News';
alter table public.news add column if not exists excerpt text;
alter table public.news add column if not exists body text;
alter table public.news add column if not exists image_url text;
alter table public.news add column if not exists image_alt text;
alter table public.news add column if not exists status text default 'published';

alter table public.gallery add column if not exists caption text;
alter table public.gallery add column if not exists category text default 'Community';
alter table public.gallery add column if not exists image_url text;
alter table public.gallery add column if not exists image_alt text;
alter table public.gallery add column if not exists status text default 'published';

alter table public.members add column if not exists category text default 'Community';
alter table public.members add column if not exists location text;
alter table public.members add column if not exists phone text;
alter table public.members add column if not exists email text;
alter table public.members add column if not exists website text;
alter table public.members add column if not exists description text;
alter table public.members add column if not exists image_url text;
alter table public.members add column if not exists image_alt text;
alter table public.members add column if not exists status text default 'published';

alter table public.youth_hub_entries add column if not exists category text default 'Mentorship';
alter table public.youth_hub_entries add column if not exists eligibility text;
alter table public.youth_hub_entries add column if not exists deadline text;
alter table public.youth_hub_entries add column if not exists description text;
alter table public.youth_hub_entries add column if not exists link text;
alter table public.youth_hub_entries add column if not exists status text default 'published';

alter table public.volunteer_applications add column if not exists status text default 'new';
alter table public.partner_enquiries add column if not exists status text default 'new';
alter table public.contact_messages add column if not exists status text default 'new';
alter table public.newsletter_signups add column if not exists status text default 'subscribed';

-- =====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================================

create table if not exists public.staff_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'editor', 'moderator', 'viewer')),
  created_at timestamptz not null default now()
);
alter table public.staff_roles enable row level security;
grant select, insert, update, delete on public.staff_roles to authenticated;

create or replace function public.has_staff_role(allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.staff_roles
    where user_id = (select auth.uid()) and role = any (allowed_roles)
  );
$$;
revoke all on function public.has_staff_role(text[]) from public;
grant execute on function public.has_staff_role(text[]) to authenticated;

alter table public.events enable row level security;
alter table public.news enable row level security;
alter table public.gallery enable row level security;
alter table public.members enable row level security;
alter table public.youth_hub_entries enable row level security;
alter table public.volunteer_applications enable row level security;
alter table public.partner_enquiries enable row level security;
alter table public.contact_messages enable row level security;
alter table public.newsletter_signups enable row level security;

grant select on public.events, public.news, public.gallery, public.members, public.youth_hub_entries to anon;
grant insert on public.volunteer_applications, public.partner_enquiries, public.contact_messages, public.newsletter_signups to anon;
grant select, insert, update, delete on public.events, public.news, public.gallery, public.members,
  public.youth_hub_entries, public.volunteer_applications, public.partner_enquiries,
  public.contact_messages, public.newsletter_signups to authenticated;

-- Public can view published content only.
drop policy if exists "Allow public read on events" on public.events;
drop policy if exists "Allow public read on news" on public.news;
drop policy if exists "Allow public read on gallery" on public.gallery;
drop policy if exists "Allow public read on members" on public.members;
drop policy if exists "Allow public read on youth_hub_entries" on public.youth_hub_entries;
create policy "Allow public read on events" on public.events for select to anon using (status = 'published');
create policy "Allow public read on news" on public.news for select to anon using (status = 'published');
create policy "Allow public read on gallery" on public.gallery for select to anon using (status = 'published');
create policy "Allow public read on members" on public.members for select to anon using (status = 'published');
create policy "Allow public read on youth_hub_entries" on public.youth_hub_entries for select to anon using (status = 'published');

-- Public can submit forms but cannot read or modify submissions.
drop policy if exists "Allow public insert on volunteer_applications" on public.volunteer_applications;
drop policy if exists "Allow public insert on partner_enquiries" on public.partner_enquiries;
drop policy if exists "Allow public insert on contact_messages" on public.contact_messages;
drop policy if exists "Allow public insert on newsletter_signups" on public.newsletter_signups;
create policy "Allow public insert on volunteer_applications" on public.volunteer_applications for insert to anon with check (status = 'new');
create policy "Allow public insert on partner_enquiries" on public.partner_enquiries for insert to anon with check (status = 'new');
create policy "Allow public insert on contact_messages" on public.contact_messages for insert to anon with check (status = 'new');
create policy "Allow public insert on newsletter_signups" on public.newsletter_signups for insert to anon with check (status = 'subscribed' and consent is true and consent_at is not null);

-- Public readers and contact submissions remain separate from invited staff access.
drop policy if exists "Allow auth full on events" on public.events;
drop policy if exists "Allow auth full on news" on public.news;
drop policy if exists "Allow auth full on gallery" on public.gallery;
drop policy if exists "Allow auth full on members" on public.members;
drop policy if exists "Allow auth full on youth_hub_entries" on public.youth_hub_entries;
drop policy if exists "Allow auth full on volunteer_applications" on public.volunteer_applications;
drop policy if exists "Allow auth full on partner_enquiries" on public.partner_enquiries;
drop policy if exists "Allow auth full on contact_messages" on public.contact_messages;
drop policy if exists "Allow auth full on newsletter_signups" on public.newsletter_signups;
create policy "Allow auth full on events" on public.events for all to authenticated using (public.has_staff_role(array['owner','editor']::text[])) with check (public.has_staff_role(array['owner','editor']::text[]));
create policy "Allow auth full on news" on public.news for all to authenticated using (public.has_staff_role(array['owner','editor']::text[])) with check (public.has_staff_role(array['owner','editor']::text[]));
create policy "Allow auth full on gallery" on public.gallery for all to authenticated using (public.has_staff_role(array['owner','editor']::text[])) with check (public.has_staff_role(array['owner','editor']::text[]));
create policy "Allow auth full on members" on public.members for all to authenticated using (public.has_staff_role(array['owner','editor']::text[])) with check (public.has_staff_role(array['owner','editor']::text[]));
create policy "Allow auth full on youth_hub_entries" on public.youth_hub_entries for all to authenticated using (public.has_staff_role(array['owner','editor']::text[])) with check (public.has_staff_role(array['owner','editor']::text[]));
create policy "Allow auth full on volunteer_applications" on public.volunteer_applications for all to authenticated using (public.has_staff_role(array['owner','editor']::text[])) with check (public.has_staff_role(array['owner','editor']::text[]));
create policy "Allow auth full on partner_enquiries" on public.partner_enquiries for all to authenticated using (public.has_staff_role(array['owner','editor']::text[])) with check (public.has_staff_role(array['owner','editor']::text[]));
create policy "Allow auth full on contact_messages" on public.contact_messages for all to authenticated using (public.has_staff_role(array['owner','editor']::text[])) with check (public.has_staff_role(array['owner','editor']::text[]));
create policy "Allow auth full on newsletter_signups" on public.newsletter_signups for all to authenticated using (public.has_staff_role(array['owner','editor']::text[])) with check (public.has_staff_role(array['owner','editor']::text[]));
create policy "Staff can read content" on public.events for select to authenticated using (public.has_staff_role(array['owner','editor','viewer']::text[]));
create policy "Staff can read news" on public.news for select to authenticated using (public.has_staff_role(array['owner','editor','viewer']::text[]));
create policy "Staff can read gallery" on public.gallery for select to authenticated using (public.has_staff_role(array['owner','editor','viewer']::text[]));
create policy "Staff can read members" on public.members for select to authenticated using (public.has_staff_role(array['owner','editor','viewer']::text[]));
create policy "Staff can read youth hub" on public.youth_hub_entries for select to authenticated using (public.has_staff_role(array['owner','editor','viewer']::text[]));
create policy "Staff can read volunteer inbox" on public.volunteer_applications for select to authenticated using (public.has_staff_role(array['owner','editor','moderator']::text[]));
create policy "Staff can read partner inbox" on public.partner_enquiries for select to authenticated using (public.has_staff_role(array['owner','editor','moderator']::text[]));
create policy "Staff can read contact inbox" on public.contact_messages for select to authenticated using (public.has_staff_role(array['owner','editor','moderator']::text[]));
create policy "Staff can read newsletter list" on public.newsletter_signups for select to authenticated using (public.has_staff_role(array['owner','editor','moderator']::text[]));

-- Storage Bucket Setup for 'naba-site'
insert into storage.buckets (id, name, public)
values ('naba-site', 'naba-site', true)
on conflict (id) do nothing;

drop policy if exists "Allow public view naba-site images" on storage.objects;
create policy "Allow public view naba-site images"
on storage.objects for select to anon using (bucket_id = 'naba-site');

drop policy if exists "Allow authenticated upload naba-site images" on storage.objects;
create policy "Allow authenticated upload naba-site images"
on storage.objects for insert to authenticated with check (bucket_id = 'naba-site' and public.has_staff_role(array['owner','editor']::text[]));

drop policy if exists "Allow authenticated update naba-site images" on storage.objects;
create policy "Allow authenticated update naba-site images"
on storage.objects for update to authenticated using (bucket_id = 'naba-site' and public.has_staff_role(array['owner','editor']::text[])) with check (bucket_id = 'naba-site' and public.has_staff_role(array['owner','editor']::text[]));

drop policy if exists "Allow authenticated delete naba-site images" on storage.objects;
create policy "Allow authenticated delete naba-site images"
on storage.objects for delete to authenticated using (bucket_id = 'naba-site' and public.has_staff_role(array['owner','editor']::text[]));


-- 10. Site Settings (Top Ribbon / Ticker & global settings)
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

drop policy if exists "Public read site_settings" on public.site_settings;
create policy "Public read site_settings"
  on public.site_settings for select
  using (true);

drop policy if exists "Auth write site_settings" on public.site_settings;
create policy "Auth write site_settings"
  on public.site_settings for all
  using (public.has_staff_role(array['owner','editor']::text[]))
  with check (public.has_staff_role(array['owner','editor']::text[]));

insert into public.site_settings (key, value)
values (
  'ticker',
  '{"enabled": true, "items": ["Youth Hub is now live · Mentorship applications open", "Edinburgh to Lagos Road Trip · 6 Nov 2027", "70+ Community Businesses Listed"]}'::jsonb
)
on conflict (key) do nothing;
