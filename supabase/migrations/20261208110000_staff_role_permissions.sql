begin;

alter table public.events add column if not exists image_alt text;
alter table public.news add column if not exists image_alt text;
alter table public.gallery add column if not exists image_alt text;
alter table public.members add column if not exists image_alt text;
alter table public.volunteer_applications add column if not exists role_type text;
alter table public.volunteer_applications add column if not exists age smallint;
alter table public.volunteer_applications add column if not exists guardian_consent boolean not null default false;
alter table public.volunteer_applications add column if not exists guardian_contact text;
alter table public.volunteer_applications add column if not exists support_area text;
alter table public.volunteer_applications add column if not exists about text;
alter table public.partner_enquiries add column if not exists type text;
alter table public.newsletter_signups add column if not exists consent boolean not null default false;
alter table public.newsletter_signups add column if not exists consent_at timestamptz;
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
    select 1
    from public.staff_roles
    where user_id = (select auth.uid())
      and role = any (allowed_roles)
  );
$$;

revoke all on function public.has_staff_role(text[]) from public;
grant execute on function public.has_staff_role(text[]) to authenticated;

drop policy if exists "Staff can read assigned role" on public.staff_roles;
drop policy if exists "Owners manage staff roles" on public.staff_roles;
create policy "Staff can read assigned role"
  on public.staff_roles for select to authenticated
  using (user_id = (select auth.uid()) or public.has_staff_role(array['owner']::text[]));
create policy "Owners manage staff roles"
  on public.staff_roles for all to authenticated
  using (public.has_staff_role(array['owner']::text[]))
  with check (public.has_staff_role(array['owner']::text[]));

drop policy if exists "Allow auth full on events" on public.events;
drop policy if exists "Allow auth full on news" on public.news;
drop policy if exists "Allow auth full on gallery" on public.gallery;
drop policy if exists "Allow auth full on members" on public.members;
drop policy if exists "Allow auth full on youth_hub_entries" on public.youth_hub_entries;
drop policy if exists "Allow auth full on volunteer_applications" on public.volunteer_applications;
drop policy if exists "Allow auth full on partner_enquiries" on public.partner_enquiries;
drop policy if exists "Allow auth full on contact_messages" on public.contact_messages;
drop policy if exists "Allow auth full on newsletter_signups" on public.newsletter_signups;
drop policy if exists "Staff can read content" on public.events;
drop policy if exists "Staff can read news" on public.news;
drop policy if exists "Staff can read gallery" on public.gallery;
drop policy if exists "Staff can read members" on public.members;
drop policy if exists "Staff can read youth hub" on public.youth_hub_entries;
drop policy if exists "Staff can read volunteer inbox" on public.volunteer_applications;
drop policy if exists "Staff can read partner inbox" on public.partner_enquiries;
drop policy if exists "Staff can read contact inbox" on public.contact_messages;
drop policy if exists "Staff can read newsletter list" on public.newsletter_signups;
drop policy if exists "Allow public insert on newsletter_signups" on public.newsletter_signups;
create policy "Allow public insert on newsletter_signups"
  on public.newsletter_signups for insert to anon
  with check (status = 'subscribed' and consent is true and consent_at is not null);

drop policy if exists "Staff read content" on public.events;
create policy "Staff read content"
  on public.events for select to authenticated
  using (public.has_staff_role(array['owner', 'editor', 'viewer']::text[]));
drop policy if exists "Editors manage events" on public.events;
create policy "Editors manage events"
  on public.events for all to authenticated
  using (public.has_staff_role(array['owner', 'editor']::text[]))
  with check (public.has_staff_role(array['owner', 'editor']::text[]));

drop policy if exists "Staff read news" on public.news;
create policy "Staff read news"
  on public.news for select to authenticated
  using (public.has_staff_role(array['owner', 'editor', 'viewer']::text[]));
drop policy if exists "Editors manage news" on public.news;
create policy "Editors manage news"
  on public.news for all to authenticated
  using (public.has_staff_role(array['owner', 'editor']::text[]))
  with check (public.has_staff_role(array['owner', 'editor']::text[]));

drop policy if exists "Staff read gallery" on public.gallery;
create policy "Staff read gallery"
  on public.gallery for select to authenticated
  using (public.has_staff_role(array['owner', 'editor', 'viewer']::text[]));
drop policy if exists "Editors manage gallery" on public.gallery;
create policy "Editors manage gallery"
  on public.gallery for all to authenticated
  using (public.has_staff_role(array['owner', 'editor']::text[]))
  with check (public.has_staff_role(array['owner', 'editor']::text[]));

drop policy if exists "Staff read members" on public.members;
create policy "Staff read members"
  on public.members for select to authenticated
  using (public.has_staff_role(array['owner', 'editor', 'viewer']::text[]));
drop policy if exists "Editors manage members" on public.members;
create policy "Editors manage members"
  on public.members for all to authenticated
  using (public.has_staff_role(array['owner', 'editor']::text[]))
  with check (public.has_staff_role(array['owner', 'editor']::text[]));

drop policy if exists "Staff read youth hub" on public.youth_hub_entries;
create policy "Staff read youth hub"
  on public.youth_hub_entries for select to authenticated
  using (public.has_staff_role(array['owner', 'editor', 'viewer']::text[]));
drop policy if exists "Editors manage youth hub" on public.youth_hub_entries;
create policy "Editors manage youth hub"
  on public.youth_hub_entries for all to authenticated
  using (public.has_staff_role(array['owner', 'editor']::text[]))
  with check (public.has_staff_role(array['owner', 'editor']::text[]));

drop policy if exists "Staff read volunteer applications" on public.volunteer_applications;
create policy "Staff read volunteer applications"
  on public.volunteer_applications for select to authenticated
  using (public.has_staff_role(array['owner', 'editor', 'moderator']::text[]));
drop policy if exists "Editors manage volunteer applications" on public.volunteer_applications;
create policy "Editors manage volunteer applications"
  on public.volunteer_applications for all to authenticated
  using (public.has_staff_role(array['owner', 'editor']::text[]))
  with check (public.has_staff_role(array['owner', 'editor']::text[]));

drop policy if exists "Staff read partner enquiries" on public.partner_enquiries;
create policy "Staff read partner enquiries"
  on public.partner_enquiries for select to authenticated
  using (public.has_staff_role(array['owner', 'editor', 'moderator']::text[]));
drop policy if exists "Editors manage partner enquiries" on public.partner_enquiries;
create policy "Editors manage partner enquiries"
  on public.partner_enquiries for all to authenticated
  using (public.has_staff_role(array['owner', 'editor']::text[]))
  with check (public.has_staff_role(array['owner', 'editor']::text[]));

drop policy if exists "Staff read contact messages" on public.contact_messages;
create policy "Staff read contact messages"
  on public.contact_messages for select to authenticated
  using (public.has_staff_role(array['owner', 'editor', 'moderator']::text[]));
drop policy if exists "Editors manage contact messages" on public.contact_messages;
create policy "Editors manage contact messages"
  on public.contact_messages for all to authenticated
  using (public.has_staff_role(array['owner', 'editor']::text[]))
  with check (public.has_staff_role(array['owner', 'editor']::text[]));

drop policy if exists "Staff read newsletter signups" on public.newsletter_signups;
create policy "Staff read newsletter signups"
  on public.newsletter_signups for select to authenticated
  using (public.has_staff_role(array['owner', 'editor', 'moderator']::text[]));
drop policy if exists "Editors manage newsletter signups" on public.newsletter_signups;
create policy "Editors manage newsletter signups"
  on public.newsletter_signups for all to authenticated
  using (public.has_staff_role(array['owner', 'editor']::text[]))
  with check (public.has_staff_role(array['owner', 'editor']::text[]));

drop policy if exists "Auth write site_settings" on public.site_settings;
drop policy if exists "Role based site settings write" on public.site_settings;
create policy "Role based site settings write"
  on public.site_settings for all to authenticated
  using (public.has_staff_role(array['owner', 'editor']::text[]))
  with check (public.has_staff_role(array['owner', 'editor']::text[]));

drop policy if exists "Allow authenticated upload naba-site images" on storage.objects;
drop policy if exists "Allow authenticated update naba-site images" on storage.objects;
drop policy if exists "Allow authenticated delete naba-site images" on storage.objects;
create policy "Editors upload naba-site images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'naba-site' and public.has_staff_role(array['owner', 'editor']::text[]));
create policy "Editors update naba-site images"
  on storage.objects for update to authenticated
  using (bucket_id = 'naba-site' and public.has_staff_role(array['owner', 'editor']::text[]))
  with check (bucket_id = 'naba-site' and public.has_staff_role(array['owner', 'editor']::text[]));
create policy "Editors delete naba-site images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'naba-site' and public.has_staff_role(array['owner', 'editor']::text[]));

commit;
