-- Number Problems (ADR 0061): showcase guests, and the rule checked on every reset.
--
-- Loaded after schedule-results.sql (seed files load in name order) and adds to
-- its showcase Event, so re-run it after re-running that file:
--   docker exec -i supabase_db_event-planner psql -U postgres -d postgres < supabase/seeds/showcase-number-problems.sql
--
-- Two parts:
--
--   1. Three Guests that stay, one per state, for the Owner's Home, guest list and
--      drawer, the Back Office Call Round and the Schedule Results labels. The
--      showcase's own two `sms_dead` guests are Unreachable by Message as well.
--   2. One scenario per row of the rule (docs/bad-numbers-plan.md, "The states"),
--      built, checked against public.event_number_problems and then rolled back,
--      so a reset fails the moment the rule stops doing what the plan says.
--
-- One `do` block for the same reason as schedule-results.sql: `db reset` prepares a
-- seed file's statements up front.

begin;

set local client_min_messages = warning;

do $seed$
declare
  v_event constant uuid := '00000000-0000-4000-b000-000000000010';
  v_owner constant uuid := '00000000-0000-4000-a000-000000000004';
  v_live_round constant uuid := '00000000-0000-4000-8e10-000000000001';
  v_save_the_date constant uuid := '00000000-0000-4000-8d10-000000000001';
  v_confirmation constant uuid := '00000000-0000-4000-8d10-000000000002';
  v_advance_reminder constant uuid := '00000000-0000-4000-8d10-000000000005';
  v_dead constant uuid := '00000000-0000-4000-8c11-000000000001';
  v_wrong constant uuid := '00000000-0000-4000-8c11-000000000002';
  v_unreachable constant uuid := '00000000-0000-4000-8c11-000000000003';
  v_wrong_rows text;
begin

if not exists (select 1 from events where id = v_event) then
  raise exception 'showcase-number-problems needs the schedule results showcase Event';
end if;

delete from guests where id in (v_dead, v_wrong, v_unreachable);

-- ---------------------------------------------------------------------------
-- 1. Showcase guests
-- ---------------------------------------------------------------------------
-- Added with the rest of the list 40 days ago, so their numbers date from then.

insert into guests (id, event_id, name, phone_number, amount, side, rsvp_status, created_at)
values
  (v_dead,        v_event, 'אורי ברקוביץ',  '+972549990001', 2, 'groom', 'pending', now() - interval '40 days'),
  (v_wrong,       v_event, 'שירה אלמוג',     '+972549990002', 1, 'bride', 'pending', now() - interval '40 days'),
  (v_unreachable, v_event, 'נועם בן חיים',   '+972549990003', 3, 'groom', 'pending', now() - interval '40 days');

-- Called in the live round: one line is dead, one rings someone else. Neither
-- touches the RSVP.
insert into call_logs (round_id, guest_id, outcome, notes, called_by, called_at)
values
  (v_live_round, v_dead, 'not_connected', 'מספר לא מחובר', v_owner, now() - interval '15 minutes'),
  (v_live_round, v_wrong, 'wrong_person', 'לא מכירה אתכם', v_owner, now() - interval '12 minutes'),
  (v_live_round, v_unreachable, null, null, null, null);

-- The save the date: WhatsApp has never heard of the number, and the SMS Fallback
-- failed too.
insert into message_deliveries (id, schedule_id, guest_id, status, delivery_method, triggered_by, created_at)
values (md5(v_save_the_date::text || v_unreachable::text)::uuid, v_save_the_date, v_unreachable,
        'pending', 'whatsapp', 'scheduled', (select sent_at from schedules where id = v_save_the_date));

insert into message_delivery_attempts (delivery_id, channel, status, error_code, error_message, triggered_by, sent_at, created_at, updated_at)
select md5(v_save_the_date::text || v_unreachable::text)::uuid, 'whatsapp', 'failed', 131026,
       'Message undeliverable', 'scheduled', s.sent_at, s.sent_at, s.sent_at + interval '30 seconds'
from schedules s where s.id = v_save_the_date;

insert into message_delivery_attempts (delivery_id, channel, status, error_message, triggered_by, sent_at, created_at, updated_at)
select md5(v_save_the_date::text || v_unreachable::text)::uuid, 'sms', 'failed',
       'Carrier rejected the message', 'fallback', s.sent_at + interval '10 minutes',
       s.sent_at + interval '10 minutes', s.sent_at + interval '11 minutes'
from schedules s where s.id = v_save_the_date;

-- The live Advance Reminder went out after the calls, and skipped the two numbers
-- the calls proved wrong, the way prepareAudience records it.
insert into message_deliveries (schedule_id, guest_id, status, not_sent_reason, delivery_method, triggered_by, created_at)
select v_advance_reminder, x.guest_id, 'not_sent', x.reason, 'whatsapp', 'scheduled', s.sent_at
from schedules s
cross join (values (v_dead, 'dead_number'), (v_wrong, 'wrong_person')) as x(guest_id, reason)
where s.id = v_advance_reminder;

select string_agg(format('%s: %s', g.name, coalesce(p.problem, 'none')), ', ')
  into v_wrong_rows
from (values (v_dead, 'dead_number'), (v_wrong, 'wrong_person'), (v_unreachable, 'unreachable_by_message'))
       as want(guest_id, problem)
join guests g on g.id = want.guest_id
left join lateral (select public.guest_number_problem(want.guest_id) as problem) p on true
where p.problem is distinct from want.problem;

if v_wrong_rows is not null then
  raise exception 'number problems showcase is off: %', v_wrong_rows;
end if;

-- ---------------------------------------------------------------------------
-- 2. The rule, one scenario per row, rolled back
-- ---------------------------------------------------------------------------
-- Every scenario Guest is added 40 days ago. An older, finished round (3 days ago)
-- sits behind the live one, so a call can be followed by a later call.

begin
  insert into call_rounds (id, event_id, schedule_id, round_number, started_by, created_at, completed_at)
  values ('00000000-0000-4000-8e1f-000000000001', v_event, null, null, v_owner,
          now() - interval '3 days', now() - interval '3 days');

  create temp table _np (
    k text primary key,
    id uuid not null,
    phone text not null,
    want text
  ) on commit drop;

  insert into _np (k, id, phone, want) values
    ('nothing',               '00000000-0000-4000-8c1f-000000000001', '+972549991001', null),
    ('dead call',             '00000000-0000-4000-8c1f-000000000002', '+972549991002', 'dead_number'),
    ('wrong call',            '00000000-0000-4000-8c1f-000000000003', '+972549991003', 'wrong_person'),
    ('wrong beats dead',      '00000000-0000-4000-8c1f-000000000004', '+972549991004', 'wrong_person'),
    ('evidence before save',  '00000000-0000-4000-8c1f-000000000005', '+972549991005', null),
    ('confirmed call clears', '00000000-0000-4000-8c1f-000000000006', '+972549991006', null),
    ('no answer',             '00000000-0000-4000-8c1f-000000000007', '+972549991007', null),
    ('131026 and sms failed', '00000000-0000-4000-8c1f-000000000008', '+972549991008', 'unreachable_by_message'),
    ('131026, sms could go',  '00000000-0000-4000-8c1f-000000000009', '+972549991009', null),
    ('131026 abroad',         '00000000-0000-4000-8c1f-000000000010', '+447700900010', 'unreachable_by_message'),
    ('delivered later',       '00000000-0000-4000-8c1f-000000000011', '+972549991011', null),
    ('marketing cap',         '00000000-0000-4000-8c1f-000000000012', '+972549991012', null),
    ('replied despite 131026','00000000-0000-4000-8c1f-000000000013', '+972549991013', null),
    ('dead, then delivered',  '00000000-0000-4000-8c1f-000000000014', '+972549991014', null),
    ('number changed',        '00000000-0000-4000-8c1f-000000000015', '+972549991015', null);

  insert into guests (id, event_id, name, phone_number, amount, rsvp_status, created_at)
  select id, v_event, 'בדיקה: ' || k, phone, 1, 'pending', now() - interval '40 days'
  from _np;

  -- Calls. Old round 3 days ago, live round 20 minutes ago.
  insert into call_logs (round_id, guest_id, outcome, called_by, called_at)
  select r.round_id, n.id, r.outcome::call_outcome, v_owner, r.at
  from (values
    ('dead call',             v_live_round, 'not_connected', now() - interval '20 minutes'),
    ('wrong call',            v_live_round, 'wrong_person',  now() - interval '20 minutes'),
    ('wrong beats dead',      '00000000-0000-4000-8e1f-000000000001'::uuid, 'wrong_person', now() - interval '3 days'),
    ('wrong beats dead',      v_live_round, 'not_connected', now() - interval '20 minutes'),
    ('evidence before save',  v_live_round, 'not_connected', now() - interval '20 minutes'),
    ('confirmed call clears', '00000000-0000-4000-8e1f-000000000001'::uuid, 'not_connected', now() - interval '3 days'),
    ('confirmed call clears', v_live_round, 'confirmed', now() - interval '20 minutes'),
    ('no answer',             v_live_round, 'no_answer', now() - interval '20 minutes'),
    ('dead, then delivered',  '00000000-0000-4000-8e1f-000000000001'::uuid, 'not_connected', now() - interval '3 days'),
    ('number changed',        v_live_round, 'not_connected', now() - interval '20 minutes')
  ) as r(k, round_id, outcome, at)
  join _np n using (k);

  -- Attempts: a = the save the date (16+ days ago), b = the confirmation, later.
  insert into message_deliveries (id, schedule_id, guest_id, status, delivery_method, triggered_by, created_at)
  select md5(s.id::text || n.id::text)::uuid, s.id, n.id, 'pending', 'whatsapp', 'scheduled', s.sent_at
  from _np n
  cross join schedules s
  where s.id in (v_save_the_date, v_confirmation)
    and n.k in ('131026 and sms failed', '131026, sms could go', '131026 abroad', 'delivered later',
                'marketing cap', 'replied despite 131026', 'dead, then delivered');

  insert into message_delivery_attempts
    (delivery_id, channel, status, error_code, triggered_by, sent_at, delivered_at, replied_at, created_at, updated_at)
  select md5(s.id::text || n.id::text)::uuid, a.channel::delivery_method, a.status::delivery_status, a.code,
         a.trig, s.sent_at,
         case when a.status = 'delivered' then s.sent_at + interval '5 seconds' end,
         case when a.replied then s.sent_at + interval '3 minutes' end,
         s.sent_at + a.after, s.sent_at + a.after + interval '30 seconds'
  from (values
    ('131026 and sms failed',  'a', 'whatsapp', 'failed',    131026, 'scheduled', false, interval '0'),
    ('131026 and sms failed',  'a', 'sms',      'failed',    null,   'fallback',  false, interval '10 minutes'),
    ('131026, sms could go',   'a', 'whatsapp', 'failed',    131026, 'scheduled', false, interval '0'),
    ('131026 abroad',          'a', 'whatsapp', 'failed',    131026, 'scheduled', false, interval '0'),
    ('delivered later',        'a', 'whatsapp', 'failed',    131026, 'scheduled', false, interval '0'),
    ('delivered later',        'a', 'sms',      'failed',    null,   'fallback',  false, interval '10 minutes'),
    ('delivered later',        'b', 'whatsapp', 'delivered', null,   'scheduled', false, interval '0'),
    ('marketing cap',          'a', 'whatsapp', 'failed',    131049, 'scheduled', false, interval '0'),
    ('marketing cap',          'a', 'sms',      'failed',    null,   'fallback',  false, interval '10 minutes'),
    ('replied despite 131026', 'a', 'whatsapp', 'failed',    131026, 'scheduled', true,  interval '0'),
    ('replied despite 131026', 'a', 'sms',      'failed',    null,   'fallback',  false, interval '10 minutes'),
    ('dead, then delivered',   'b', 'whatsapp', 'delivered', null,   'scheduled', false, interval '0')
  ) as a(k, which, channel, status, code, trig, replied, after)
  join _np n using (k)
  join schedules s on s.id = case a.which when 'a' then v_save_the_date else v_confirmation end;

  -- 'dead, then delivered': the delivery has to come after the call to clear it.
  update message_delivery_attempts a
     set created_at = now() - interval '2 days',
         delivered_at = now() - interval '2 days',
         sent_at = now() - interval '2 days',
         updated_at = now() - interval '2 days'
    from message_deliveries d, _np n
   where a.delivery_id = d.id and d.guest_id = n.id and n.k = 'dead, then delivered';

  -- Saving the same number again moves phone_set_at past the call (the trigger
  -- stamps the server's time, whatever is sent). Changing it does the same.
  update guests set phone_set_at = now() - interval '100 days'
   where id = (select id from _np where k = 'evidence before save');
  update guests set phone_number = '+972549992015'
   where id = (select id from _np where k = 'number changed');

  if (select phone_set_at from guests where id = (select id from _np where k = 'evidence before save'))
     is distinct from now() then
    raise exception 'number problems: re-saving the same number did not stamp phone_set_at';
  end if;

  select string_agg(format('%s (want %s, got %s)', n.k, coalesce(n.want, 'none'), coalesce(p.problem, 'none')), '; ')
    into v_wrong_rows
  from _np n
  left join public.event_number_problems(v_event) p on p.guest_id = n.id
  where p.problem is distinct from n.want;

  if v_wrong_rows is not null then
    raise exception 'number problem rule is off: %', v_wrong_rows;
  end if;

  -- The set form and the one-guest form agree.
  if exists (
    select 1 from _np n
    where public.guest_number_problem(n.id) is distinct from n.want
  ) then
    raise exception 'guest_number_problem disagrees with event_number_problems';
  end if;

  raise exception using message = 'number_problems_checked', errcode = 'NPCHK';
exception
  when sqlstate 'NPCHK' then
    null; -- every scenario held; the rollback leaves only the showcase guests
end;

end
$seed$;

commit;
