import { getEffectiveUser, getUserProfile } from '@/features/auth/queries';
import { getAllUserEvents, getDraftEvent } from '@/features/events/queries';
import { toEventsPageCard } from '@/features/events';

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

  const isVisitor = !!user.isVisitor;
  const now = new Date();
  return {
    user,
    profile,
    events,
    draft,
    isVisitor,
    // An account from before the profile step moved to sign-in, still without
    // a name: it answers it once, from here rather than in onboarding.
    needsProfile: !isVisitor && !!profile && !profile.initialSetupComplete,
    shellUser: {
      id: user.id,
      name: user.displayName || '',
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
    },
    cards: events.map((event) => toEventsPageCard(event, user.id, now)),
    firstName: (profile?.fullName || '').trim().split(/\s+/)[0] || undefined,
  };
}
