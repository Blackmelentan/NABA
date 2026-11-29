begin;

alter table public.events add column if not exists end_date text;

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

drop policy if exists "Allow public insert on volunteer_applications" on public.volunteer_applications;
drop policy if exists "Allow public insert on partner_enquiries" on public.partner_enquiries;
drop policy if exists "Allow public insert on contact_messages" on public.contact_messages;
drop policy if exists "Allow public insert on newsletter_signups" on public.newsletter_signups;
create policy "Allow public insert on volunteer_applications" on public.volunteer_applications for insert to anon with check (status = 'new');
create policy "Allow public insert on partner_enquiries" on public.partner_enquiries for insert to anon with check (status = 'new');
create policy "Allow public insert on contact_messages" on public.contact_messages for insert to anon with check (status = 'new');
create policy "Allow public insert on newsletter_signups" on public.newsletter_signups for insert to anon with check (status = 'subscribed');

drop policy if exists "Allow auth full on events" on public.events;
drop policy if exists "Allow auth full on news" on public.news;
drop policy if exists "Allow auth full on gallery" on public.gallery;
drop policy if exists "Allow auth full on members" on public.members;
drop policy if exists "Allow auth full on youth_hub_entries" on public.youth_hub_entries;
drop policy if exists "Allow auth full on volunteer_applications" on public.volunteer_applications;
drop policy if exists "Allow auth full on partner_enquiries" on public.partner_enquiries;
drop policy if exists "Allow auth full on contact_messages" on public.contact_messages;
drop policy if exists "Allow auth full on newsletter_signups" on public.newsletter_signups;
create policy "Allow auth full on events" on public.events for all to authenticated using (true) with check (true);
create policy "Allow auth full on news" on public.news for all to authenticated using (true) with check (true);
create policy "Allow auth full on gallery" on public.gallery for all to authenticated using (true) with check (true);
create policy "Allow auth full on members" on public.members for all to authenticated using (true) with check (true);
create policy "Allow auth full on youth_hub_entries" on public.youth_hub_entries for all to authenticated using (true) with check (true);
create policy "Allow auth full on volunteer_applications" on public.volunteer_applications for all to authenticated using (true) with check (true);
create policy "Allow auth full on partner_enquiries" on public.partner_enquiries for all to authenticated using (true) with check (true);
create policy "Allow auth full on contact_messages" on public.contact_messages for all to authenticated using (true) with check (true);
create policy "Allow auth full on newsletter_signups" on public.newsletter_signups for all to authenticated using (true) with check (true);

insert into storage.buckets (id, name, public)
values ('naba-site', 'naba-site', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Allow public view naba-site images" on storage.objects;
drop policy if exists "Allow authenticated upload naba-site images" on storage.objects;
drop policy if exists "Allow authenticated update naba-site images" on storage.objects;
drop policy if exists "Allow authenticated delete naba-site images" on storage.objects;
create policy "Allow public view naba-site images"
on storage.objects for select to anon using (bucket_id = 'naba-site');
create policy "Allow authenticated upload naba-site images"
on storage.objects for insert to authenticated with check (bucket_id = 'naba-site');
create policy "Allow authenticated update naba-site images"
on storage.objects for update to authenticated using (bucket_id = 'naba-site') with check (bucket_id = 'naba-site');
create policy "Allow authenticated delete naba-site images"
on storage.objects for delete to authenticated using (bucket_id = 'naba-site');

commit;
