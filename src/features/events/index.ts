// Feature exports for events
// This file provides a clean API for importing event-related code

export * from './schemas';
export * from './actions';
export * from './types';

// Pure helpers, safe for client bundles. Queries stay out of this barrel and
// are imported from '@/features/events/queries' directly.
export {
  buildEventTitle,
  buildEventTitleParts,
  buildHostDetails,
  buildOccasionPhrase,
  buildApproachingLine,
  buildCelebrationLine,
  buildTodayLine,
  readEventTypeKey,
  readHostNames,
  type EventHostNames,
} from './utils/event-title';
export {
  ONBOARDING_STEPS,
  resolveResumeStep,
  hasAnswered,
} from './utils/onboarding-progress';
export {
  toEventsPageCard,
  toEventsPageDraft,
  splitEventsPageCards,
  type EventsPageCard,
  type EventsPageDraft,
} from './utils/events-page';
export {
  KULULU_TRANSPORTATION_WORDING,
  KULULU_TRANSPORTATION_CHECKBOX_WORDING,
  TRANSPORTATION_WORDING_MAX_LENGTH,
  ownerTransportationWording,
  transportationWording,
  validateTransportationGroupUrl,
  storedTransportationGroupUrl,
  transportationGroupFor,
  type TransportationGroupUrlError,
} from './utils/transportation-question';
