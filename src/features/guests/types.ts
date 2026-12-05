/**
 * One person read from the Owner's WhatsApp during a linked-device import
 * (backlog 0017). `phone` is international digits with no `+`
 * (`972548129777`), the form WhatsApp addresses people by.
 *
 * The two names come from different places and are rarely both present:
 * `savedName` is what the Owner saved the person as on their phone (only a
 * small share of contacts reach a linked device this way), `pushName` is what
 * the person calls themselves on WhatsApp.
 */
export interface WhatsAppPerson {
  phone: string;
  savedName: string | null;
  pushName: string | null;
  /**
   * Unix seconds of the last message in the Owner's one-on-one chat with them,
   * or null when they have none. The Contacts tab lists only people with a
   * saved name or a one-on-one chat (ADR 0044).
   */
  lastChatAt: number | null;
}

export interface WhatsAppGroup {
  id: string;
  subject: string;
  members: WhatsAppPerson[];
  /** Members whose phone number could not be resolved - shown, never imported. */
  unresolvedCount: number;
  /** Unix seconds of the group chat's last message; orders the Groups tab. */
  lastActivityAt: number | null;
}

export type WhatsAppImportErrorReason =
  /** The code was never entered, or the phone rejected it. */
  | 'pairing_timeout'
  /** WhatsApp refused the link or closed the session. */
  | 'connection_closed'
  /** The whole import ran past its deadline. */
  | 'timeout'
  | 'unknown';

/**
 * What a running import session reports (`runWhatsAppImport`'s `onEvent`).
 * `groups` can arrive twice: once right after linking (phones complete, names
 * thin) and again once the sync settles (names filled in) - the later one
 * replaces the earlier.
 */
export type WhatsAppImportEvent =
  | { type: 'code'; code: string }
  | { type: 'linked' }
  | { type: 'groups'; groups: WhatsAppGroup[] }
  | { type: 'contacts'; contacts: WhatsAppPerson[] }
  | { type: 'done' }
  | { type: 'error'; reason: WhatsAppImportErrorReason };

/**
 * `GET /api/events/[eventId]/whatsapp-import/[sessionId]`: a session's row as
 * the page polls it. The result travels only once, on `done`; until then the
 * page gets a count, since it polls every second or two.
 */
export type WhatsAppImportSessionView =
  | { status: 'requesting' }
  | { status: 'code'; code: string }
  | { status: 'linked'; groupCount: number | null }
  | { status: 'done'; groups: WhatsAppGroup[]; contacts: WhatsAppPerson[] }
  | { status: 'error'; error: WhatsAppImportErrorReason };

/** Everything the WhatsApp import can fail with, as the client sees it. */
export type WhatsAppImportError = WhatsAppImportErrorReason | 'invalid_phone';

/**
 * `useWhatsAppImport`'s view of one session. `groups` and `contacts` outlive
 * the status changes they arrive during, so they sit beside the union.
 */
export type WhatsAppImportState = {
  groups: WhatsAppGroup[] | null;
  contacts: WhatsAppPerson[] | null;
} & (
  | { status: 'idle' }
  /** Waiting for WhatsApp to hand out a pairing code. */
  | { status: 'requesting' }
  /** Code on screen, waiting for the Owner to enter it on their phone. */
  | { status: 'code'; code: string }
  /** Linked, reading groups and contacts. */
  | { status: 'linked'; groupCount: number | null }
  /** Everything read; the device has already been unlinked server-side. */
  | { status: 'done' }
  | { status: 'error'; error: WhatsAppImportError }
);

/**
 * Where a record stands against one group's open membership draft: in or out
 * as saved, or moving on Save.
 */
export type MembershipStanding = 'in' | 'out' | 'joining' | 'leaving';

/**
 * What is proved wrong with a Guest's current phone number (CONTEXT.md: Number
 * Problem, ADR 0061). Derived by `public.event_number_problems`, never stored.
 */
export const NUMBER_PROBLEMS = ['wrong_person', 'dead_number', 'unreachable_by_message'] as const;
export type NumberProblem = (typeof NUMBER_PROBLEMS)[number];
