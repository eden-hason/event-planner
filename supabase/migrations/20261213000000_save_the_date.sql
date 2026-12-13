-- The Save the Date: a fifth Schedule Type on the current Message Plan (ADR 0064).
--
-- A Save the Date tells Guests the Event is coming and when, before the
-- Invitation. It is not an Ask: no RSVP buttons, nothing is answered from it.
-- ADR 0053 made the Invitation always ask and dropped the Classic non-asking
-- Initial Invitation, so this is a type of its own rather than an Invitation
-- with the asking switched off. Its messages are written in code like the rest
-- of the plan (ADR 0055); this migration only gives the rows a place.
--
-- No Event is seeded with one. An Operator adds it from the Back Office as an
-- Extra Schedule, undated, and the Owner dates and writes it like any other
-- Schedule. So nothing here touches seed_current_message_plan_schedules.
--
-- 1. The Schedule Type, sorted just before the Invitation.
-- 2. own_image_url / own_video_url on schedules: the Save the Date's own image
--    and video, apart from the Event's invitation image and video (which the
--    RSVP page and Home also show). Both may be stored so a switch between
--    image and video keeps the other file; `attachment` says which one is sent.
--    The files go in the existing public buckets (invitations,
--    invitation-videos) under the Event's folder, so the existing storage
--    policies already cover them.
-- 3. enforce_schedule_message_plan learns the type: current plan only,
--    attachment image / video / none, no gift button, the audience fixed to
--    everyone who has not declined, at most one per Event, and not added once
--    the Invitation has gone out. The trigger now also fires on own_*_url and
--    target_status, so neither can be written around it.
-- 4. A second trigger keeps the Save the Date before the Invitation: neither
--    may be dated so that the Save the Date is not earlier. The app checks the
--    same rule first and says it in the Owner's words; this is the backstop.
--
-- Expiring a Save the Date whose Invitation went out first is the Dispatcher's
-- (expiryReason), beside the other expiry rules.
--
-- No new table, so no Visitor decision (visitor-guard.sql).

-- --------------------------------------------------------------------------
-- 1. The Schedule Type
-- --------------------------------------------------------------------------

do $$
declare
  v_invitation_order int;
begin
  select sort_order into v_invitation_order
    from public.schedule_types where key = 'invitation';
  if v_invitation_order is null then
    raise exception 'schedule_types has no invitation row to sort the Save the Date before';
  end if;

  update public.schedule_types
     set sort_order = sort_order + 1
   where sort_order >= v_invitation_order;

  insert into public.schedule_types (key, name, sort_order, execution_kind)
  values ('save_the_date', 'Save the Date', v_invitation_order, 'message');
end;
$$;

-- --------------------------------------------------------------------------
-- 2. The Save the Date's own media
-- --------------------------------------------------------------------------

alter table public.schedules
  add column own_image_url text,
  add column own_video_url text;

comment on column public.schedules.own_image_url is
  'Save the Date only (ADR 0064): its own image, apart from the Event''s invitation image. Public URL in the invitations bucket. Sent when attachment = image.';
comment on column public.schedules.own_video_url is
  'Save the Date only (ADR 0064): its own video, apart from the Event''s invitation video. Public URL in the invitation-videos bucket. Sent when attachment = video.';

comment on column public.schedules.attachment is
  'Current Message Plan Asks and the Save the Date: image, video (Invitation and Save the Date only) or none. The Save the Date sends its own_*_url, the Asks the Event''s.';

-- --------------------------------------------------------------------------
-- 3. What a Save the Date may carry
-- --------------------------------------------------------------------------

-- Unchanged from 20261115000000 but for the lines marked Save the Date.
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

  -- Save the Date: only it carries its own media, on either plan.
  if v_key is distinct from 'save_the_date'
     and (new.own_image_url is not null or new.own_video_url is not null) then
    raise exception 'Only a Save the Date carries its own image or video'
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

-- Fires on the new columns and on target_status too, so the Save the Date's
-- audience and media cannot be written around it.
drop trigger enforce_schedule_message_plan on public.schedules;
create trigger enforce_schedule_message_plan
  before insert or update of event_id, schedule_type_id, template_id, personal_message,
    wording, personal_text, attachment, gift_button, target_status, own_image_url, own_video_url
  on public.schedules
  for each row execute function public.enforce_schedule_message_plan();

-- --------------------------------------------------------------------------
-- 4. The Save the Date comes before the Invitation
-- --------------------------------------------------------------------------

-- Judged only when both are dated, and only when a Due Time (or the row's
-- type) actually changes, so a Dispatcher's write to a sent row is never
-- refused for an order it did not set.
create or replace function public.guard_save_the_date_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key   text;
  v_other timestamptz;
begin
  if new.scheduled_date is null then
    return new;
  end if;
  if tg_op = 'UPDATE'
     and new.scheduled_date is not distinct from old.scheduled_date
     and new.schedule_type_id is not distinct from old.schedule_type_id then
    return new;
  end if;

  select st.key into v_key from public.schedule_types st where st.id = new.schedule_type_id;

  if v_key = 'save_the_date' then
    select min(s.scheduled_date) into v_other
      from public.schedules s
      join public.schedule_types st on st.id = s.schedule_type_id
     where s.event_id = new.event_id and st.key = 'invitation';
    if v_other is not null and new.scheduled_date >= v_other then
      raise exception 'A Save the Date must be due before the Invitation (%)', v_other
        using errcode = 'check_violation';
    end if;
  elsif v_key = 'invitation' then
    select max(s.scheduled_date) into v_other
      from public.schedules s
      join public.schedule_types st on st.id = s.schedule_type_id
     where s.event_id = new.event_id and st.key = 'save_the_date';
    if v_other is not null and new.scheduled_date <= v_other then
      raise exception 'The Invitation must be due after the Save the Date (%)', v_other
        using errcode = 'check_violation';
    end if;
  end if;

  return new;
end;
$$;

comment on function public.guard_save_the_date_order() is
  'Keeps a Save the Date due before its Event''s Invitation, judged when either is dated (ADR 0064).';

create trigger guard_save_the_date_order
  before insert or update of scheduled_date, schedule_type_id
  on public.schedules
  for each row execute function public.guard_save_the_date_order();

-- --------------------------------------------------------------------------
-- 5. Guard
-- --------------------------------------------------------------------------

do $$
declare
  v_std int;
  v_inv int;
begin
  select sort_order into v_std from public.schedule_types where key = 'save_the_date';
  select sort_order into v_inv from public.schedule_types where key = 'invitation';
  if v_std is null or v_inv is null or v_std >= v_inv then
    raise exception 'save_the_date did not land before invitation (% vs %)', v_std, v_inv;
  end if;
  if not public.schedule_type_is_message((select id from public.schedule_types where key = 'save_the_date')) then
    raise exception 'save_the_date is not a message Schedule Type';
  end if;
  if exists (
    select 1 from public.schedules s
     where s.own_image_url is not null or s.own_video_url is not null
  ) then
    raise exception 'own media landed on existing Schedules';
  end if;
end;
$$;
