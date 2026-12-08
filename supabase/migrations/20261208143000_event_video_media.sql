begin;

alter table public.events add column if not exists video_url text;

commit;
