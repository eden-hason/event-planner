-- Number Problems demo Event (ADR 0061): a small wedding to try the new controls on.
--
-- Loaded by `npx supabase db reset` after operator.sql (seed files load in name
-- order). Never runs against production: `supabase db push` applies migrations
-- only. Re-runnable by hand, which deletes the Event and rebuilds it with every
-- time relative to now():
--   docker exec -i supabase_db_event-planner psql -U postgres -d postgres < supabase/seeds/showcase-number-problems-demo.sql
--
-- Owner: edenhason91@gmail.com, the local Operator from operator.sql, so one
-- sign-in shows both the Owner's app and the Back Office. The Event is
-- "רוני ואביב - דמו מספרים", 21 days out, paid, 28 guests.
--
-- The story:
--   invitation      8 days ago   to everyone
--   confirmation    4 days ago   to everyone; 8 confirm, 3 decline
--   earlier round   3 days ago   finished: a dead line, a wrong person, a dead
--                                line whose number was fixed since, and one
--                                unreachable guest who answered the call
--   follow-up       1 day ago    to the pending; the two numbers the round
--                                proved wrong (and the fixed one, before the
--                                fix) were held back as Not sent
--   live round      20 min ago   in progress: one more dead line and one more
--                                wrong person found, the rest still to call
--
-- The guests to look at (everyone else is an ordinary guest):
--   דנה לוי        Dead Number, found in the live round (outcome shown, undoable)
--   יואב כהן       Dead Number, from the earlier round (in "דולגו" in the live round)
--   מיכל פרץ       Wrong Person, found in the live round
--   עומר ביטון     Wrong Person, from the earlier round (in "דולגו")
--   שני אזולאי     Unreachable by Message: WhatsApp 131026 and the SMS failed
--   אסף דהן        Unreachable by Message, same
--   Daniel Brooks  Unreachable by Message: a UK number, so no SMS is ever tried
--   רועי גבאי      was a Dead Number; the Owner fixed the number, so no longer
--   תמר חדד        was unreachable, then answered the earlier round's call
--
-- Things to try: Home's "מספרים דורשים בדיקה" action and /guests?issue=numbers;
-- a guest's tag and drawer notice, and editing the number (even to the same one)
-- to clear it; the Back Office Call Round's two new outcome buttons on any
-- uncalled guest, the "דולגו" section and the unreachable guests listed first;
-- the follow-up's Schedule Results showing the Not sent reasons.
--
-- One `do` block for the reason schedule-results.sql gives: `db reset` prepares a
-- seed file's statements up front.

begin;

set local client_min_messages = warning;

delete from events where id = '00000000-0000-4000-b000-000000000040';

do $seed$
declare
  v_event constant uuid := '00000000-0000-4000-b000-000000000040';
  v_owner constant uuid := '00000000-0000-4000-a000-000000000002';
  v_earlier_round constant uuid := '00000000-0000-4000-8e40-000000000001';
  v_live_round constant uuid := '00000000-0000-4000-8e40-000000000002';
  v_off text;
begin

if not exists (select 1 from auth.users where id = v_owner) then
  raise exception 'the Number Problems demo needs the local Operator from operator.sql';
end if;

-- A wedding with a date makes seed_schedules_on_event_ready write the default
-- plan. Paid with a gift of 100 records, so the whole list is inside the package.
insert into events (id, user_id, title, event_date, status, event_type_id, billing_status)
select v_event, v_owner, 'רוני ואביב - דמו מספרים',
       ((now() at time zone 'Asia/Jerusalem')::date + 21)::timestamp at time zone 'UTC',
       'published', et.id, 'paid'
from event_types et
where et.key = 'wedding';

insert into event_billing_events (event_id, to_status, provider, kind, amount, channel, record_count, payment_method, note)
values (v_event, 'paid', 'manual', 'plan', 0, 'whatsapp_calls', 100, 'gift', 'Local seed: Number Problems demo');

-- ---------------------------------------------------------------------------
-- The sent schedules, claimed from the seeded plan the way schedule-results.sql
-- claims them: deleted and re-inserted as sent, since a sent row's sent_at is
-- set by trigger and a sent message is frozen.
-- ---------------------------------------------------------------------------

drop table if exists _demo_s;
create temp table _demo_s (
  k           integer primary key,  -- 0 invitation, 1 confirmation, 2 follow-up, 3 call plan
  type_key    text not null,
  nth         integer not null,
  id          uuid not null,
  sent_at     timestamptz not null,
  template_id uuid
) on commit drop;

insert into _demo_s (k, type_key, nth, id, sent_at)
values
  (0, 'initial_invitation', 1, '00000000-0000-4000-8d40-000000000001', now() - interval '8 days'),
  (1, 'confirmation',       1, '00000000-0000-4000-8d40-000000000002', now() - interval '4 days'),
  (2, 'confirmation',       2, '00000000-0000-4000-8d40-000000000003', now() - interval '1 day'),
  (3, 'phone_call',         1, '00000000-0000-4000-8d40-000000000004', now() - interval '20 minutes');

drop table if exists _demo_seeded;
create temp table _demo_seeded on commit drop as
select s.*, st.key as type_key,
       row_number() over (
         partition by s.schedule_type_id
         order by s.scheduled_date nulls last, s.target_status nulls first
       ) as nth
from schedules s
join schedule_types st on st.id = s.schedule_type_id
where s.event_id = v_event;

update _demo_s set template_id = sd.template_id
  from _demo_seeded sd
 where sd.type_key = _demo_s.type_key and sd.nth = _demo_s.nth;

delete from schedules where id in (select sd.id from _demo_seeded sd join _demo_s using (type_key, nth));

insert into schedules (id, event_id, schedule_type_id, template_id, scheduled_date, target_status, status, sent_at, dispatched_at, custom_text)
select _demo_s.id, sd.event_id, sd.schedule_type_id, sd.template_id, _demo_s.sent_at,
       sd.target_status, 'sent', _demo_s.sent_at, _demo_s.sent_at, sd.custom_text
from _demo_s
join _demo_seeded sd using (type_key, nth);

if (select count(*) from schedules where event_id = v_event and status = 'sent') <> 4 then
  raise exception 'the Number Problems demo could not claim its four sent schedules';
end if;

-- ---------------------------------------------------------------------------
-- Guests. `role` is the guest's story: conf / decl answered the confirmation,
-- pend never answered, and the rest are the ones the header lists.
-- ---------------------------------------------------------------------------

drop table if exists _demo_g;
create temp table _demo_g (
  rn    integer primary key,
  id    uuid not null,
  name  text not null,
  role  text not null,
  phone text not null
) on commit drop;

insert into _demo_g (rn, id, name, role, phone)
select rn, ('00000000-0000-4000-8c40-' || lpad(rn::text, 12, '0'))::uuid, name, role,
       case when role = 'U3' then '+447700900123' else '+97250444' || lpad(rn::text, 4, '0') end
from (values
  ( 1, 'נועה שפירא',    'conf'), ( 2, 'איתי קליין',     'conf'), ( 3, 'יעל רוזנברג',   'conf'),
  ( 4, 'אורי שלום',     'conf'), ( 5, 'הדר יוסף',       'conf'), ( 6, 'עידו נחום',     'conf'),
  ( 7, 'ליאת מזרחי',    'conf'), ( 8, 'יונתן אברהם',    'conf'), ( 9, 'מאיה פרידמן',   'decl'),
  (10, 'אביב אוחיון',   'decl'), (11, 'נטע עמר',        'decl'), (12, 'ענבל בן חיים',  'pend'),
  (13, 'ניר כהן',       'pend'), (14, 'קרן לוי',        'pend'), (15, 'תומר מזרחי',    'pend'),
  (16, 'אפרת דהן',      'pend'), (17, 'עמית שפירא',     'pend'), (18, 'גיל אברהם',     'pend'),
  (19, 'רוני חדד',      'pend'), (20, 'דנה לוי',        'D1'),   (21, 'יואב כהן',      'D2'),
  (22, 'מיכל פרץ',      'W1'),   (23, 'עומר ביטון',     'W2'),   (24, 'שני אזולאי',    'U1'),
  (25, 'אסף דהן',       'U2'),   (26, 'Daniel Brooks',  'U3'),   (27, 'רועי גבאי',     'F1'),
  (28, 'תמר חדד',       'P1')
) as v(rn, name, role);

-- D1 / W1 are the live round's finds, D2 / W2 the earlier round's. U1-U3 are
-- Unreachable by Message, F1 the fixed number, P1 the unreachable guest who
-- answered a call.

insert into guests (id, event_id, name, phone_number, amount, side, rsvp_status, created_at)
select id, v_event, name, phone, 1 + rn % 3, case when rn % 2 = 0 then 'bride' else 'groom' end,
       'pending', now() - interval '30 days'
from _demo_g;

-- ---------------------------------------------------------------------------
-- What each message did. Dead lines and the unreachable fail on WhatsApp with
-- 131026 and their SMS Fallback fails too, except the UK number, which never
-- gets one. Wrong numbers are someone else's live phone, so they arrive.
-- The follow-up went to whoever was pending a day ago, and held back the two
-- numbers the earlier round proved wrong and the dead line not yet fixed.
-- ---------------------------------------------------------------------------

drop table if exists _demo_send;
create temp table _demo_send on commit drop as
select s.k, s.id as schedule_id, s.template_id, g.id as guest_id, g.rn, g.role,
       s.sent_at + make_interval(secs => g.rn * 2) as sent_at,
       case
         when s.k = 2 and g.role = 'D2' then 'not_sent:dead_number'
         when s.k = 2 and g.role = 'F1' then 'not_sent:dead_number'
         when s.k = 2 and g.role = 'W2' then 'not_sent:wrong_person'
         when g.role in ('D1', 'D2', 'F1', 'U1', 'U2', 'P1') then 'failed+sms'
         when g.role = 'U3' then 'failed'
         when g.role in ('conf', 'decl') and s.k = 1 then 'read'
         when g.rn % 2 = 0 then 'read'
         else 'delivered'
       end as outcome
from _demo_s s
join _demo_g g on true
where s.k in (0, 1)
   or (s.k = 2 and g.role in ('pend', 'D1', 'D2', 'W1', 'W2', 'U1', 'U2', 'U3', 'F1'));

insert into message_deliveries (id, schedule_id, guest_id, status, not_sent_reason, delivery_method, triggered_by, template_id, created_at)
select md5(schedule_id::text || guest_id::text)::uuid, schedule_id, guest_id,
       case when outcome like 'not_sent:%' then 'not_sent' else 'pending' end::delivery_status,
       case when outcome like 'not_sent:%' then split_part(outcome, ':', 2) end,
       'whatsapp', 'scheduled', template_id, sent_at
from _demo_send;

insert into message_delivery_attempts (delivery_id, channel, status, template_id, error_code, error_message, triggered_by, sent_at, delivered_at, read_at, created_at, updated_at)
select md5(schedule_id::text || guest_id::text)::uuid, 'whatsapp',
       case when outcome like 'failed%' then 'failed' else outcome end::delivery_status,
       template_id,
       case when outcome like 'failed%' then 131026 end,
       case when outcome like 'failed%' then 'Message undeliverable' end,
       'scheduled', sent_at,
       case when outcome in ('delivered', 'read') then sent_at + interval '5 seconds' end,
       case when outcome = 'read' then sent_at + interval '20 minutes' end,
       sent_at,
       case outcome
         when 'read' then sent_at + interval '20 minutes'
         when 'delivered' then sent_at + interval '5 seconds'
         else sent_at + interval '30 seconds'
       end
from _demo_send
where outcome not like 'not_sent:%';

insert into message_delivery_attempts (delivery_id, channel, status, error_message, triggered_by, sent_at, created_at, updated_at)
select md5(schedule_id::text || guest_id::text)::uuid, 'sms', 'failed', 'Carrier rejected the message',
       'fallback', sent_at + interval '10 minutes', sent_at + interval '10 minutes', sent_at + interval '11 minutes'
from _demo_send
where outcome = 'failed+sms';

-- ---------------------------------------------------------------------------
-- Answers to the confirmation, on its page, over its first day
-- ---------------------------------------------------------------------------

insert into guest_interactions (guest_id, schedule_id, interaction_type, metadata, created_at)
select g.id, s.id,
       case g.role when 'conf' then 'rsvp_confirm' else 'rsvp_decline' end::interaction_type,
       case g.role
         when 'conf' then jsonb_build_object('channel', 'page', 'guestCount', 1 + g.rn % 3, 'mealCounts', '{}'::jsonb)
         else jsonb_build_object('channel', 'page')
       end,
       s.sent_at + interval '25 minutes' + g.rn * interval '40 minutes'
from _demo_g g
join _demo_s s on s.k = 1
where g.role in ('conf', 'decl');

update guests
   set rsvp_status = case g.role when 'conf' then 'confirmed' else 'declined' end::"RSVP_STATUS",
       rsvp_changed_at = s.sent_at + interval '25 minutes' + g.rn * interval '40 minutes',
       rsvp_change_source = 'guest'
  from _demo_g g
  join _demo_s s on s.k = 1
 where guests.id = g.id and g.role in ('conf', 'decl');

-- ---------------------------------------------------------------------------
-- The earlier round, three days ago and finished: everyone pending then
-- ---------------------------------------------------------------------------

insert into call_rounds (id, event_id, schedule_id, round_number, started_by, created_at, completed_at)
values (v_earlier_round, v_event, null, null, v_owner, now() - interval '3 days', now() - interval '3 days' + interval '3 hours');

insert into call_logs (round_id, guest_id, outcome, notes, called_by, called_at)
select v_earlier_round, g.id, c.outcome::call_outcome, c.note,
       case when c.outcome is not null then v_owner end,
       case when c.outcome is not null then now() - interval '3 days' + g.rn * interval '4 minutes' end
from _demo_g g
left join (values
  ('D2', 'not_connected', 'המספר לא מחובר'),
  ('W2', 'wrong_person',  'ענתה מישהי שלא מכירה אותם'),
  ('F1', 'not_connected', null),
  ('P1', 'confirmed',     'וואטסאפ לא עובד אצלה, מגיעה'),
  ('pend', 'no_answer',   null)
) as c(role, outcome, note) on c.role = g.role and (g.role <> 'pend' or g.rn in (12, 13, 14))
where g.role not in ('conf', 'decl');

update guests
   set rsvp_status = 'confirmed',
       rsvp_changed_at = now() - interval '3 days' + g.rn * interval '4 minutes',
       rsvp_change_source = 'admin_call',
       rsvp_changed_by = v_owner,
       rsvp_changed_by_name = 'Kululu'
  from _demo_g g
 where guests.id = g.id and g.role = 'P1';

-- The Owner fixed רועי גבאי's number since: a changed number starts over, so
-- the earlier round's dead line and the held-back follow-up no longer count.
update guests g
   set phone_number = '+972504449927'
  from _demo_g
 where g.id = _demo_g.id and _demo_g.role = 'F1';

-- ---------------------------------------------------------------------------
-- The live round, started 20 minutes ago on the plan's first call: everyone
-- still pending. Two new finds and one no-answer so far; the rest are for you.
-- ---------------------------------------------------------------------------

insert into call_rounds (id, event_id, schedule_id, round_number, started_by, created_at, completed_at)
select v_live_round, v_event, id, null, v_owner, sent_at, null
from _demo_s where k = 3;

insert into call_logs (round_id, guest_id, outcome, notes, called_by, called_at)
select v_live_round, g.id, c.outcome::call_outcome, c.note,
       case when c.outcome is not null then v_owner end,
       case when c.outcome is not null then c.at end
from _demo_g g
join guests cur on cur.id = g.id and cur.rsvp_status = 'pending'
left join (values
  ('D1', 'not_connected', 'צליל של מספר לא מחובר', now() - interval '15 minutes'),
  ('W1', 'wrong_person',  'לא מכיר אתכם', now() - interval '10 minutes'),
  ('pend', 'no_answer',   null, now() - interval '12 minutes')
) as c(role, outcome, note, at) on c.role = g.role and (g.role <> 'pend' or g.rn = 15);

-- ---------------------------------------------------------------------------
-- Guard: every guest reads as the header says
-- ---------------------------------------------------------------------------

with want(role, problem) as (
  values ('D1', 'dead_number'), ('D2', 'dead_number'),
         ('W1', 'wrong_person'), ('W2', 'wrong_person'),
         ('U1', 'unreachable_by_message'), ('U2', 'unreachable_by_message'),
         ('U3', 'unreachable_by_message')
)
select string_agg(format('%s (%s): %s', g.name, g.role, coalesce(p.problem, 'none')), ', ')
  into v_off
from _demo_g g
left join want w on w.role = g.role
left join public.event_number_problems(v_event) p on p.guest_id = g.id
where p.problem is distinct from w.problem;

if v_off is not null then
  raise exception 'Number Problems demo is off: %', v_off;
end if;

end
$seed$;

commit;
