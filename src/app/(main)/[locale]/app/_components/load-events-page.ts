import { getEffectiveUser, getUserProfile } from '@/features/auth/queries';
import { getAllUserEvents, getDraftEvent } from '@/features/events/queries';
import { toEventsPageCard, toEventsPageDraft } from '@/features/events';

/**
 * Everything the Events Page and its shell render with - shared by `/app` and
 * `/app/new`, where the onboarding sheet sits over the same page.
 */
export async function loadEventsPage() {
  const [user, profile, events, draft] = await Promise.all([
    getEffectiveUser(),
    getUserProfile(),
    getAllUserEvents(),
    getDraftEvent(),
  ]);
  if (!user) return null;

  const now = new Date();
  return {
    user,
    profile,
    events,
    draft,
    shellUser: {
      id: user.id,
      name: user.displayName || '',
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
    },
    cards: events.map((event) => toEventsPageCard(event, user.id, now)),
    draftCard: draft ? toEventsPageDraft(draft) : null,
    firstName: (profile?.fullName || '').trim().split(/\s+/)[0] || undefined,
  };
}
