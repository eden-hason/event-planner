-- A fourth Save the Date Video style, the silver tray, sold on /moments. The
-- Back Office stores a video's style, so its check has to allow the new one.

alter table public.moments_videos
  drop constraint moments_videos_style_check,
  add constraint moments_videos_style_check
    check (style in ('beach', 'embroidery', 'envelope', 'tray'));
