-- A public bucket for the sample videos on Kululu's marketing pages, first of all
-- Kululu Moments (CONTEXT.md, "Save the Date Video").
--
-- They live in Storage rather than in the repo because they are megabytes of
-- binary that change on their own schedule. File names carry a version
-- (beach-720.v1.mp4) and are cached for a year, so a video is replaced by
-- uploading a new version, never by overwriting.
--
-- No storage.objects policies, on purpose. A public bucket already serves its
-- files by URL without one; a select policy would only add listing. Without
-- insert, update or delete policies no app user can write here, Visitors
-- included: Kululu uploads with the service role, through
-- scripts/upload-marketing-videos.mjs.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('marketing-videos', 'marketing-videos', true, 10485760, array['video/mp4'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
