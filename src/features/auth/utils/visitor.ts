/**
 * A Visitor is someone planning an Event without an account (ADR 0028).
 * In Supabase terms that is an anonymous user, but "anonymous" stays inside
 * this module: everywhere else the app speaks of Visitors.
 */

/** Anything that carries Supabase's anonymous flag - a user or JWT claims. */
type MaybeAnonymous = { is_anonymous?: boolean | null } | null | undefined;

export function isVisitor(user: MaybeAnonymous): boolean {
  return user?.is_anonymous === true;
}

/**
 * Supabase's error codes for "that phone / Google account already belongs to
 * someone". When saving they are not failures: they mean the Visitor already
 * has an account, and is asked before being signed in to it and their Event
 * discarded.
 *
 * Google gives `email_exists` when its email is already a Kululu user's, and
 * `identity_already_exists` when that Google account itself is linked to one.
 */
const EXISTING_ACCOUNT_CODES = new Set([
  'phone_exists',
  'email_exists',
  'identity_already_exists',
]);

export function isExistingAccountError(code: string | null | undefined): boolean {
  return !!code && EXISTING_ACCOUNT_CODES.has(code);
}

/**
 * What a Server Action returns when a Visitor tries something that needs an
 * account - sending, inviting, importing, paying (ADR 0028). The client gates
 * these up front with the save page, so this is the backstop.
 */
export const SAVE_REQUIRED = 'Save your event first';

/** Holds the Visitor's user id across a sign-in to an existing account. */
export const VISITOR_COOKIE = 'kululu_visitor';

/**
 * For the cookies that carry a save or sign-in across an OTP or a Google round
 * trip: long enough for that, short enough that a sign-in abandoned today does
 * not drop a draft started next week.
 */
export const ROUND_TRIP_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: 60 * 30,
};

/**
 * Set once a Visitor has been forgotten. Read and cleared by the browser,
 * which shows the one-time "your event was not saved" dialog.
 */
export const VISITOR_DROPPED_COOKIE = 'kululu_visitor_dropped';

/** The name typed on the save page, carried across the Google round trip. */
export const SAVE_NAME_COOKIE = 'kululu_save_name';

/** Where the save page was opened from, so the Google round trip returns there. */
export const SAVE_RETURN_COOKIE = 'kululu_save_return';

/** Only a path on this site may be returned to - never an absolute URL. */
export function safeReturnPath(path: string | null | undefined, fallback = '/app'): string {
  return path && path.startsWith('/') && !path.startsWith('//') ? path : fallback;
}

/**
 * The ways into the app that are not on the way to anything in particular: the
 * app's own front, the Events Page, and the retired `/start`. A sign-in that
 * goes on to one of these may be tried without an account; one heading
 * anywhere else - a Co-planner Link, an Owner Message link into an Event - may
 * not, because a Visitor cannot get there (ADR 0059).
 */
const GENERIC_DESTINATIONS = new Set(['/', '/app', '/app/new', '/start']);

/** True when sign-in was reached on the way to somewhere specific. */
export function hasDestination(next: string | null | undefined): boolean {
  if (!next) return false;
  const path = next.split(/[?#]/)[0].replace(/^\/en(?=\/|$)/, '').replace(/\/+$/, '');
  return !GENERIC_DESTINATIONS.has(path || '/');
}

/**
 * Why a Visitor was sent to save. A gated action names itself, so the page can
 * say why saving comes first; the header pill and the other ways in give none.
 */
const SAVE_REASONS = ['send', 'invite', 'import', 'pay', 'share', 'test', 'anotherEvent'] as const;
export type SaveReason = (typeof SAVE_REASONS)[number];

export function parseSaveReason(value: string | null | undefined): SaveReason | undefined {
  return SAVE_REASONS.find((reason) => reason === value);
}

/**
 * The Save Event page, opened from `from` - where saving returns them, and
 * where its back button goes.
 *
 * `googleExists` is Google's return with an account that already has one: the
 * page opens on that question rather than on the form.
 */
export function savePageHref(
  from: string,
  { reason, googleExists }: { reason?: SaveReason; googleExists?: boolean } = {},
): string {
  const params = new URLSearchParams({ from: safeReturnPath(from) });
  if (reason) params.set('reason', reason);
  if (googleExists) params.set('exists', '1');
  return `/save?${params}`;
}
