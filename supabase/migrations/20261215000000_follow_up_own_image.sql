-- A Follow-up may carry its own image (ADR 0065, closes backlog 0040).
--
-- Message media is now chosen on each Schedule's own screen rather than on the
-- Event details page. The Invitation keeps attaching the Event's invitation
-- image and video (the RSVP page and Home show the same artwork), but a
-- Follow-up may now upload an image of its own instead of reusing the Event's.
--
-- own_image_url on a Follow-up follows one rule, so no row needs a backfill:
--   attachment = image, own_image_url null      -> the Event's invitation image
--   attachment = image, own_image_url not null  -> the Follow-up's own image
--   attachment = none                           -> nothing
-- Every Follow-up written so far has own_image_url null, which already reads
-- as "the Event's image", exactly what it sent before.
--
-- enforce_schedule_message_plan changes in its own-media check only:
--   - the Save the Date may carry its own image and video (unchanged)
--   - a Follow-up may carry its own image, never its own video
--   - nothing else carries own media; the Invitation's are the Event's
-- The rest of the function is copied unchanged from 20261213000000.
--
-- No new table, so no Visitor decision (visitor-guard.sql).

-- --------------------------------------------------------------------------
-- 1. What may carry its own media
-- --------------------------------------------------------------------------

-- Unchanged from 20261213000000 but for the own-media check.
create or replace function public.enforce_schedule_message_plan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan public.message_plan;
  v_key  text;
  v_bespoke boolean;
begin
  select e.message_plan into v_plan from public.events e where e.id = new.event_id;
  select st.key into v_key from public.schedule_types st where st.id = new.schedule_type_id;

  if v_plan is null then
    return new;  -- the foreign key reports the missing Event
  end if;

  -- Own media (ADRs 0064, 0065): the Save the Date its own image and video,
  -- a Follow-up its own image, nothing else either.
  if v_key = 'follow_up' then
    if new.own_video_url is not null then
      raise exception 'A Follow-up carries its own image, never its own video'
        using errcode = 'check_violation';
    end if;
  elsif v_key is distinct from 'save_the_date'
     and (new.own_image_url is not null or new.own_video_url is not null) then
    raise exception 'Only a Save the Date or a Follow-up carries its own media'
      using errcode = 'check_violation';
  end if;

  if v_plan = 'classic' then
    if v_key in ('invitation', 'follow_up', 'save_the_date') then
      raise exception 'Schedule Type % belongs to the current Message Plan; Event % is Classic', v_key, new.event_id
        using errcode = 'check_violation';
    end if;
    if new.wording is not null or new.personal_text is not null
       or new.attachment is not null or new.gift_button is not null then
      raise exception 'wording, personal_text, attachment and gift_button are for the current Message Plan; Event % is Classic', new.event_id
        using errcode = 'check_violation';
    end if;
    return new;
  end if;

  -- current
  -- The one exception: a Bespoke Template of this same Event, on an
  -- initial_invitation Schedule an Operator writes by hand. It is sent as
  -- written, through the catalog path (rendersFromMessagePlan), and carries
  -- none of the plan's choices.
  v_bespoke := new.template_id is not null and exists (
    select 1 from public.message_templates mt
     where mt.id = new.template_id and mt.event_id = new.event_id
  );
  if v_bespoke then
    if v_key is distinct from 'initial_invitation' then
      raise exception 'A Bespoke Template on the current Message Plan goes on an initial_invitation Schedule, not %', v_key
        using errcode = 'check_violation';
    end if;
    if new.personal_message is not null or new.wording is not null or new.personal_text is not null
       or new.attachment is not null or new.gift_button is not null then
      raise exception 'A Bespoke Template Schedule carries no message choices'
        using errcode = 'check_violation';
    end if;
    return new;
  end if;

  if v_key in ('initial_invitation', 'confirmation', 'advance_reminder') then
    raise exception 'Schedule Type % belongs to the Classic Message Plan; Event % is on the current one', v_key, new.event_id
      using errcode = 'check_violation';
  end if;

  if not public.schedule_type_is_message(new.schedule_type_id) then
    if new.wording is not null or new.personal_text is not null
       or new.attachment is not null or new.gift_button is not null then
      raise exception 'A Schedule of type % carries no message choices', v_key
        using errcode = 'check_violation';
    end if;
    return new;
  end if;

  if new.template_id is not null or new.personal_message is not null then
    raise exception 'A Schedule on the current Message Plan has no template_id or Classic personal_message (ADR 0055)'
      using errcode = 'check_violation';
  end if;

  new.wording := coalesce(new.wording, 'kululu');

  if v_key in ('invitation', 'follow_up') then
    new.attachment := coalesce(new.attachment, 'none');
    if v_key = 'follow_up' and new.attachment = 'video' then
      raise exception 'A Follow-up attaches the image or nothing, never the video'
        using errcode = 'check_violation';
    end if;
    if new.gift_button is not null then
      raise exception 'An Ask has no gift button' using errcode = 'check_violation';
    end if;
  elsif v_key = 'save_the_date' then
    -- Save the Date (ADR 0064).
    new.attachment := coalesce(new.attachment, 'none');
    if new.gift_button is not null then
      raise exception 'A Save the Date has no gift button' using errcode = 'check_violation';
    end if;
    -- Everyone who has not declined, whatever the writer asked for.
    new.target_status := 'not_declined';
    if exists (
      select 1 from public.schedules s
       where s.event_id = new.event_id
         and s.schedule_type_id = new.schedule_type_id
         and s.id is distinct from new.id
    ) then
      raise exception 'Event % already has a Save the Date', new.event_id
        using errcode = 'unique_violation';
    end if;
    if tg_op = 'INSERT' and exists (
      select 1 from public.schedules s
        join public.schedule_types st on st.id = s.schedule_type_id
       where s.event_id = new.event_id
         and st.key = 'invitation'
         and (s.dispatched_at is not null or s.sent_at is not null or s.status = 'sent')
    ) then
      raise exception 'The Invitation of Event % has already gone out; a Save the Date comes before it', new.event_id
        using errcode = 'check_violation';
    end if;
  elsif v_key in ('event_reminder', 'post_event') then
    new.gift_button := coalesce(new.gift_button, false);
    if new.attachment is not null then
      raise exception 'A Schedule of type % has no attachment', v_key using errcode = 'check_violation';
    end if;
  elsif new.attachment is not null or new.gift_button is not null then
    raise exception 'A Schedule of type % has no attachment or gift button', v_key
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

comment on column public.schedules.own_image_url is
  'Save the Date and Follow-up only (ADRs 0064, 0065): their own image, apart from the Event''s invitation image. Public URL in the invitations bucket. On a Follow-up, null with attachment = image sends the Event''s image.';
comment on column public.schedules.own_video_url is
  'Save the Date only (ADR 0064): its own video, apart from the Event''s invitation video. Public URL in the invitation-videos bucket. Sent when attachment = video.';
comment on column public.schedules.attachment is
  'Current Message Plan Asks and the Save the Date: image, video (Invitation and Save the Date only) or none. The Save the Date sends its own_*_url, the Invitation the Event''s, a Follow-up its own_image_url or else the Event''s image.';

-- --------------------------------------------------------------------------
-- 2. Guard
-- --------------------------------------------------------------------------

do $$
begin
  if exists (
    select 1 from public.schedules s
      join public.schedule_types st on st.id = s.schedule_type_id
     where (st.key = 'follow_up' and s.own_video_url is not null)
        or (st.key not in ('save_the_date', 'follow_up')
            and (s.own_image_url is not null or s.own_video_url is not null))
  ) then
    raise exception 'own media sits on a Schedule that may not carry it';
  end if;
  if not exists (
    select 1 from pg_trigger
     where tgname = 'enforce_schedule_message_plan'
       and tgrelid = 'public.schedules'::regclass
  ) then
    raise exception 'enforce_schedule_message_plan trigger is missing';
  end if;
end;
$$;
