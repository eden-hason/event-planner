-- Two Call Outcomes for a number that is wrong (ADR 0061): `not_connected`, the
-- line is dead, and `wrong_person`, it rings someone who is not the Guest.
-- Until now a caller could only record `no_answer` and type the reason into the
-- note, where nothing read it: about 45 calls in production say the line is not
-- connected and about 45 that the person does not know the couple.
--
-- Neither moves `rsvp_status` (the action writes it only for confirmed and
-- declined). Each one makes the Guest's current number a Dead Number or a Wrong
-- Person, derived by public.guest_number_problem in the next migration.
--
-- On its own file because a value added by `alter type ... add value` cannot be
-- used in the transaction that adds it, and the next migration's functions and
-- backfill use both.

alter type public.call_outcome add value if not exists 'not_connected';
alter type public.call_outcome add value if not exists 'wrong_person';
