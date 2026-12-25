-- The delivery page of a Save the Date Video (ADR 0066): one private link per
-- couple, /moments/<code>, in progress until the video is published and the
-- download page from then on.
--
-- Not tied to an Event: a couple can buy a video without one.
--
-- Closed to every app user. The page reads one row by its code with the service
-- role, so nobody can list the videos, and Operators will reach the table
-- through the Back Office the same way.

create table public.moments_videos (
  id uuid primary key default gen_random_uuid(),
  -- The link itself: 32 random hex characters, never guessable
  code text not null unique default replace(gen_random_uuid()::text, '-', ''),
  bride_name text not null check (btrim(bride_name) <> ''),
  groom_name text not null check (btrim(groom_name) <> ''),
  wedding_date date not null,
  style text not null check (style in ('beach', 'embroidery', 'envelope')),
  phone text not null check (phone ~ '^\+[1-9]\d{1,14}$'),
  music_path text,
  no_music_path text,
  poster_path text,
  promised_on date not null default (now() at time zone 'Asia/Jerusalem')::date,
  published_at timestamptz,
  disabled_at timestamptz,
  music_downloaded_at timestamptz,
  no_music_downloaded_at timestamptz,
  created_at timestamptz not null default now(),
  constraint moments_videos_published_with_files check (
    published_at is null
    or (music_path is not null and no_music_path is not null and poster_path is not null)
  )
);

comment on table public.moments_videos is
  'Save the Date Videos that were ordered, and the files their delivery page serves (ADR 0066).';
comment on column public.moments_videos.promised_on is
  'The day, in Israel, the page''s "ready today" refers to. On any other day it makes no promise.';
comment on column public.moments_videos.published_at is 'Null while the video is in progress.';
comment on column public.moments_videos.disabled_at is
  'Set while the link is off; the page then looks the same as for a wrong link.';
comment on column public.moments_videos.music_downloaded_at is
  'First download of the version with music. On an iPhone, the first completed share sheet.';

alter table public.moments_videos enable row level security;
revoke all on table public.moments_videos from anon, authenticated;
grant select, insert, update, delete on table public.moments_videos to service_role;

-- No permissive policy, so no app user reaches the table. This one records the
-- Visitor decision (ADR 0028), and holds if a policy for Owners is ever added.
create policy "Visitors have no access" on public.moments_videos
  as restrictive for all to authenticated
  using ((select public.is_visitor()) is false)
  with check ((select public.is_visitor()) is false);

-- Private, with no storage.objects policies: the server hands out short-lived
-- links. A file is never overwritten; a replaced one gets a new name.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('moments-videos', 'moments-videos', false, 52428800, array['video/mp4', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
