-- An Event has at most one open Call Round (ADR 0062).
--
-- A Call Round is now worked over several days and its audience is live while it is
-- open: a Guest who comes to match its target joins it. Two open rounds on one Event
-- would both claim that Guest, so the next round cannot start - and a finished one
-- cannot be reopened - while another is open. startCallRound and reopenCallRound
-- check first and say which round to finish; this index is the backstop for two
-- Operators racing each other.

create unique index call_rounds_one_open_per_event
  on public.call_rounds (event_id)
  where completed_at is null;
