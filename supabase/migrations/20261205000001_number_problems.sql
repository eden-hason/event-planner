-- Number Problems (ADR 0061, docs/bad-numbers-plan.md, phase 1).
--
-- A Guest's current number can be proved wrong in three ways, each named by its
-- evidence: a Dead Number (a call ended `not_connected`), a Wrong Person (a call
-- ended `wrong_person`), or Unreachable by Message (WhatsApp failed 131026 and the
-- SMS failed too). Dead Numbers and Wrong People stop getting messages and drop out
-- of Call Rounds; Unreachable by Message keeps getting them and is called first.
--
-- The state is derived when read, never stored. One function holds the rule, and
-- the send pipeline and every screen call it:
--
--   public.event_number_problems(event, guest default null)  the set form, for lists
--   public.guest_number_problem(guest)                       one Guest
--
-- Only evidence about the current number counts, so a Guest gets `phone_set_at`:
-- when the number was last saved. Editing the number, even saving the same one
-- again, moves it and leaves every earlier call and attempt behind. That is the
-- only way out of a Dead Number or a Wrong Person; there is no dismiss.
--
-- `phone_added_at` is not that column and must not become it: it keeps a record's
-- place in the Record Package (ADR 0033) and deliberately stays put on an edit.
--
-- Sending records the two stopping states as Not sent, so the check on
-- message_deliveries.not_sent_reason takes `dead_number` and `wrong_person`.
--
-- Last, call notes that already say "not connected" or "doesn't know you" on
-- upcoming Events become the new outcomes, so those numbers stop getting messages
-- now rather than at the next call.

-- --------------------------------------------------------------------------
-- guests.phone_set_at
-- --------------------------------------------------------------------------

alter table public.guests add column phone_set_at timestamptz;

comment on column public.guests.phone_set_at is
  'When the current phone number was last saved; null while there is none. Only calls and '
  'attempts after it count toward a Number Problem (ADR 0061). Moved by a trigger when the '
  'number changes, and by the guest edit action when the Owner saves the same number again. '
  'Not phone_added_at, which keeps the Record Package order.';

-- Records with a phone count from when they got it. Edits made before today left
-- no trace, so a number fixed earlier still carries its old evidence until it is
-- saved again.
update public.guests
   set phone_set_at = coalesce(phone_added_at, created_at)
 where phone_number is not null;

-- A new record's number dates from the record, like phone_added_at. A changed
-- number is new; a cleared one has no time. An update that keeps the
-- number but sends a different phone_set_at is a re-save of the same number, and
-- is stamped with the server's own time, never the value sent, so evidence can
-- only be left behind, not brought back.
create or replace function public.set_guest_phone_set_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.phone_number is null then
    new.phone_set_at := null;
  elsif tg_op = 'INSERT' then
    new.phone_set_at := coalesce(new.created_at, now());
  elsif new.phone_number is distinct from old.phone_number then
    new.phone_set_at := now();
  elsif new.phone_set_at is distinct from old.phone_set_at then
    new.phone_set_at := now();
  end if;
  return new;
end;
$$;

create trigger set_guest_phone_set_at
  before insert or update on public.guests
  for each row execute function public.set_guest_phone_set_at();

alter table public.guests
  add constraint guests_phone_set_at_with_phone
  check ((phone_number is null) = (phone_set_at is null));

-- --------------------------------------------------------------------------
-- Not sent, with the reason
-- --------------------------------------------------------------------------

alter table public.message_deliveries
  drop constraint message_deliveries_not_sent_reason_check,
  add constraint message_deliveries_not_sent_reason_check
    check (
      not_sent_reason is null
      or not_sent_reason in ('no_phone', 'outside_package', 'dead_number', 'wrong_person')
    );

-- --------------------------------------------------------------------------
-- The rule
-- --------------------------------------------------------------------------
-- Per Guest with a phone, counting only calls and attempts after phone_set_at:
--
--   evidence  Wrong Person    latest call ending wrong_person
--             Dead Number     latest call ending not_connected
--             Unreachable     latest WhatsApp 131026 failure, with an SMS failure; or the
--                             131026 alone when SMS is never tried on the number (the
--                             Event is WhatsApp-only, or the number is not Israeli)
--   proof     latest sign the number reaches the Guest: a call ending confirmed or
--             declined, a Delivered or Read attempt, or a reply (ADR 0057, 0058)
--
-- A state holds while its evidence is later than every proof. If more than one holds,
-- the most specific wins: Wrong Person, then Dead Number, then Unreachable by Message.
-- Never counted: no answer, and any WhatsApp failure other than 131026 (130472 and
-- 131049 are Meta's marketing cap, not the number).
--
-- An attempt's failure time is its updated_at, when the failure landed; it belongs to
-- the current number when it was made after phone_set_at. A failed attempt the Guest
-- replied to is proof, not evidence.
--
-- security invoker: an Owner sees only their own Events' calls and attempts, as RLS
-- already decides.

create or replace function public.event_number_problems(
  p_event_id uuid,
  p_guest_id uuid default null
)
returns table (guest_id uuid, problem text)
language sql
stable
security invoker
set search_path = ''
as $$
  with numbered as (
    select g.id, g.phone_set_at,
           (e.sms_fallback_enabled is false or g.phone_number not like '+972%') as sms_never
    from public.guests g
    join public.events e on e.id = g.event_id
    where g.event_id = p_event_id
      and (p_guest_id is null or g.id = p_guest_id)
      and g.phone_number is not null
      and g.phone_set_at is not null
  ),
  calls as (
    select cl.guest_id, cl.outcome, coalesce(cl.called_at, cl.updated_at) as at
    from public.call_logs cl
    join numbered n on n.id = cl.guest_id
    where cl.outcome is not null
      and coalesce(cl.called_at, cl.updated_at) > n.phone_set_at
  ),
  attempts as (
    select d.guest_id, a.channel, a.status, a.error_code, a.replied_at,
           a.delivered_at, a.read_at, a.updated_at
    from public.message_deliveries d
    join numbered n on n.id = d.guest_id
    join public.message_delivery_attempts a on a.delivery_id = d.id
    where a.created_at > n.phone_set_at
  ),
  evidence as (
    select n.id as guest_id, n.sms_never,
      (select max(c.at) from calls c
        where c.guest_id = n.id and c.outcome = 'wrong_person') as wrong_at,
      (select max(c.at) from calls c
        where c.guest_id = n.id and c.outcome = 'not_connected') as dead_at,
      (select max(a.updated_at) from attempts a
        where a.guest_id = n.id and a.channel = 'whatsapp' and a.status = 'failed'
          and a.error_code = 131026 and a.replied_at is null) as no_whatsapp_at,
      (select max(a.updated_at) from attempts a
        where a.guest_id = n.id and a.channel = 'sms' and a.status = 'failed'
          and a.replied_at is null) as sms_failed_at,
      (select max(p.at) from (
         select c.at from calls c
          where c.guest_id = n.id and c.outcome in ('confirmed', 'declined')
         union all
         select coalesce(least(a.delivered_at, a.read_at, a.replied_at), a.updated_at)
           from attempts a
          where a.guest_id = n.id
            and (a.status in ('delivered', 'read') or a.replied_at is not null)
       ) p) as proof_at
    from numbered n
  ),
  states as (
    select e.guest_id,
      case
        when e.wrong_at > coalesce(e.proof_at, '-infinity') then 'wrong_person'
        when e.dead_at > coalesce(e.proof_at, '-infinity') then 'dead_number'
        when e.no_whatsapp_at is not null
         and (e.sms_failed_at is not null or e.sms_never)
         and greatest(e.no_whatsapp_at, e.sms_failed_at) > coalesce(e.proof_at, '-infinity')
          then 'unreachable_by_message'
      end as problem
    from evidence e
  )
  select s.guest_id, s.problem from states s where s.problem is not null;
$$;

comment on function public.event_number_problems(uuid, uuid) is
  'The Number Problem of each Guest of an Event that has one (ADR 0061): dead_number, '
  'wrong_person or unreachable_by_message, from calls and attempts since phone_set_at. '
  'Pass a guest to narrow it to one. Derived, never stored; security invoker.';

create or replace function public.guest_number_problem(p_guest_id uuid)
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select p.problem
  from public.guests g
  cross join lateral public.event_number_problems(g.event_id, g.id) p
  where g.id = p_guest_id;
$$;

comment on function public.guest_number_problem(uuid) is
  'One Guest''s Number Problem, or null (ADR 0061). See event_number_problems.';

revoke execute on function public.event_number_problems(uuid, uuid) from public, anon;
revoke execute on function public.guest_number_problem(uuid) from public, anon;
grant execute on function public.event_number_problems(uuid, uuid) to authenticated, service_role;
grant execute on function public.guest_number_problem(uuid) to authenticated, service_role;

-- --------------------------------------------------------------------------
-- Backfill: call notes on upcoming Events
-- --------------------------------------------------------------------------
-- Before today a caller could only record `no_answer` and write why. A note that
-- plainly says the line is dead or the person is someone else becomes that outcome;
-- the note stays. Past Events are left alone: nothing more will be sent for them.
--
-- Not a phone that is off ("מנוי אינו זמין", "לא זמין"), so a note mentioning
-- availability is skipped, and so is one that says both things.
--
-- Production dry run on 2026-12-05: no matching note on an upcoming Event (31 match on
-- past ones: 27 not connected, 4 wrong number). Calls ending "doesn't know you" were
-- mostly recorded `declined`, which already moved the RSVP; those are left as they are.

do $$
declare
  v_expected integer;
  v_updated integer;
  v_left integer;
begin
  create temporary table _number_problem_notes on commit drop as
  select cl.id,
         case
           when cl.notes ~ '(לא מחובר|אינו מחובר|מספר לא תקין)' then 'not_connected'
           else 'wrong_person'
         end::public.call_outcome as outcome
  from public.call_logs cl
  join public.call_rounds r on r.id = cl.round_id
  join public.events e on e.id = r.event_id
  where cl.outcome = 'no_answer'
    and (e.event_date at time zone 'Asia/Jerusalem')::date
        >= (now() at time zone 'Asia/Jerusalem')::date
    and cl.notes !~ 'זמין'
    and (
      cl.notes ~ '(לא מחובר|אינו מחובר|מספר לא תקין)'
      <> cl.notes ~ '(טעות במספר|לא מכיר(ה|ים)? אתכם|לא יודע(ת|ים)? מי אתם)'
    );

  select count(*) into v_expected from _number_problem_notes;

  -- updated_at is left alone on purpose: the call happened when it happened, and
  -- the rule reads called_at first.
  update public.call_logs cl
     set outcome = n.outcome
    from _number_problem_notes n
   where cl.id = n.id;
  get diagnostics v_updated = row_count;

  if v_updated <> v_expected then
    raise exception 'call note backfill updated % calls, expected %', v_updated, v_expected;
  end if;

  select count(*) into v_left
  from public.call_logs cl
  join _number_problem_notes n on n.id = cl.id
  where cl.outcome = 'no_answer';

  if v_left > 0 then
    raise exception 'call note backfill left % calls as no_answer', v_left;
  end if;

  if exists (
    select 1 from public.guests
     where (phone_number is null) <> (phone_set_at is null)
  ) then
    raise exception 'guests.phone_set_at does not match guests.phone_number';
  end if;

  raise notice 'number problems: % call notes became outcomes', v_updated;
end;
$$;
