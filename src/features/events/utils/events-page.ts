import { daysUntil } from '@/lib/date-time';
import type { EventApp } from '../schemas';
import type { DraftEventResume, OnboardingStep } from '../types';
import { ONBOARDING_STEPS } from './onboarding-progress';

/**
 * One published Event as the Events Page shows it (ADR 0060): its art, its
 * title, and when it is - nothing about guests or venue, which belong to the
 * Event's own Home.
 */
export type EventsPageCard = {
  id: string;
  title: string;
  eventType?: string;
  /** "YYYY-MM-DD", or null when the Owner has no date yet. */
  date: string | null;
  /** Whole days until the date: 0 on the day, negative once it has passed. */
  daysLeft: number | null;
  /** The person is a co-planner here, not the Owner. */
  shared: boolean;
};

/** A Draft Event, waiting as an unfinished card. */
export type EventsPageDraft = {
  eventType: string;
  hostNames: string[];
  /** 1-based: the question the sheet will open on. */
  current: number;
  total: number;
  resumeAt: OnboardingStep;
};

export function toEventsPageCard(
  event: EventApp,
  currentUserId: string,
  now: Date = new Date(),
): EventsPageCard {
  const date = event.eventDate ? event.eventDate.slice(0, 10) : null;
  return {
    id: event.id,
    title: event.title,
    eventType: event.eventType,
    date,
    daysLeft: date ? daysUntil(date, now) : null,
    shared: event.userId !== currentUserId,
  };
}

export function toEventsPageDraft(draft: DraftEventResume): EventsPageDraft {
  const { brideName, groomName, childName } = draft;
  return {
    eventType: draft.eventType,
    hostNames: [brideName, groomName, childName].filter((n): n is string => !!n),
    current: ONBOARDING_STEPS.indexOf(draft.resumeAt) + 1,
    total: ONBOARDING_STEPS.length,
    resumeAt: draft.resumeAt,
  };
}

/**
 * Upcoming Events first, soonest first, then those with no date yet; Events
 * whose day has passed go under their own heading, most recent first.
 */
export function splitEventsPageCards(cards: EventsPageCard[]): {
  upcoming: EventsPageCard[];
  past: EventsPageCard[];
} {
  const upcoming = cards
    .filter((c) => c.daysLeft === null || c.daysLeft >= 0)
    .sort((a, b) => (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity));
  const past = cards
    .filter((c) => c.daysLeft !== null && c.daysLeft < 0)
    .sort((a, b) => (b.daysLeft ?? 0) - (a.daysLeft ?? 0));
  return { upcoming, past };
}
