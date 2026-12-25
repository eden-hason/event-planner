import type { MomentsStyleId } from '@/features/moments/types';
import type {
  BillingPaymentKind,
  BillingPaymentMethod,
  EventBillingStatus,
  EventPayment,
  RecordPackage,
  RecordPackageChannel,
} from '@/features/billing';
import type { MessagePlan } from '@/features/schedules/utils/message-plan-kind';

/**
 * Back Office view models. Vocabulary is defined in CONTEXT.md - in particular
 * Signal, Operator and the Guest Record / Guest distinction.
 */

export type OverviewStats = {
  users: number;
  /** Profiles created in the last 7 days - the "N joined this week" sub-line. */
  usersJoinedThisWeek: number;
  /** Published events only. Draft Events are interest, not events. */
  events: number;
  /** Published events dated within the next 30 days - the sub-line. */
  eventsUpcoming: number;
  /** Distinct Events with at least one payment. Gifts (payments of 0) do not count. */
  paidEvents: number;
  /** Distinct Events with a payment made this calendar month, Israel time - the sub-line. */
  paidEventsThisMonth: number;
  /** Sum of every recorded payment in shekels, top-ups included. */
  paymentsTotal: number;
  /** Sum of the payments made this calendar month, Israel time - the sub-line. */
  paymentsTotalThisMonth: number;
};

export type SignalKind =
  | 'overdue_schedule'
  | 'failed_delivery'
  | 'no_ask_planned';

/**
 * A condition derived at read time that an Operator should look at. Never
 * stored: there is no signals table and nothing to dismiss. A Signal exists
 * exactly as long as the condition producing it is true.
 */
export type Signal = {
  /** `${kind}:${sourceRowId}`. A React key only - never persist it or route on it. */
  id: string;
  kind: SignalKind;
  eventId: string;
  eventTitle: string;
  /** What is wrong, in one line */
  headline: string;
  /** The supporting fact */
  detail: string;
  /** When the condition began. Drives sort order and the age label. */
  occurredAt: string;
  /** Where the Operator goes to act on it */
  href: string;
};

export type UpcomingEvent = {
  id: string;
  title: string;
  eventDate: string;
  eventTypeName: string;
  ownerName: string;
  guestRecords: number;
  confirmed: number;
  declined: number;
  /**
   * Share of guest records that answered, yes or no: (confirmed + declined) /
   * total. 0-1, or null when there is no guest list yet. Never render null as 0%.
   */
  responseRate: number | null;
};

/**
 * One hit in the header search. Carries the owner because an Operator searching
 * "noa" is looking for a couple, not a title, and needs to see which event is
 * theirs before clicking.
 */
export type EventSearchResult = {
  id: string;
  title: string;
  eventDate: string | null;
  /** Draft Events are reachable by search but never counted. See CONTEXT.md. */
  isDraft: boolean;
  ownerName: string;
  ownerEmail: string | null;
};

export type EventsIndexStatus = 'published' | 'draft';

/** Payment as the Events index filters it: anything short of `paid` is unpaid. */
export type EventsIndexPayment = 'paid' | 'unpaid';

/** Where the Event Date sits against today. An undated Event counts as upcoming. */
export type EventsIndexTiming = 'upcoming' | 'ended';

/** When the Event was opened in the system - `created_at`, never the Event Date. */
export type EventsIndexCreated = 'week' | 'month' | 'custom';

export type EventsIndexSortKey = 'owner' | 'date' | 'created' | 'records';
export type SortDirection = 'asc' | 'desc';

export type EventsIndexFilters = {
  q: string;
  status: EventsIndexStatus | null;
  /** `event_types.key` values, any of which matches. */
  types: string[];
  payment: EventsIndexPayment | null;
  package: RecordPackageChannel | null;
  timing: EventsIndexTiming | null;
  created: EventsIndexCreated | null;
  /** Inclusive Israel calendar dates (YYYY-MM-DD), used only when `created` is `custom`. */
  createdFrom: string | null;
  createdTo: string | null;
  sort: EventsIndexSortKey;
  dir: SortDirection;
  page: number;
};

export type EventIndexRow = {
  id: string;
  title: string;
  status: 'published' | 'draft';
  eventDate: string | null;
  createdAt: string;
  eventTypeKey: string | null;
  eventTypeName: string;
  ownerName: string;
  ownerEmail: string | null;
  /** E.164, as stored on the profile. */
  ownerPhone: string | null;
  billingStatus: EventBillingStatus;
  /** The channel of the newest payment; null until the Event is paid for. */
  packageChannel: RecordPackageChannel | null;
  guestRecords: number;
};

export type EventsIndexPage = {
  rows: EventIndexRow[];
  /** Events matching the search and filters, across every page. */
  totalRows: number;
  /** Every Event in scope, before search and filters. */
  totalEvents: number;
  page: number;
  pageSize: number;
  pageCount: number;
  eventTypes: { key: string; name: string }[];
};

export type PaymentsIndexSortKey = 'date' | 'amount';

export type PaymentsIndexFilters = {
  /** Matches the paying Owner's name or email. */
  q: string;
  /** An Israel calendar year, YYYY. Always the month's year when a month is set. */
  year: string | null;
  /** An Israel calendar month, YYYY-MM, by when the payment was made. */
  month: string | null;
  /** Inclusive shekel bounds. */
  minAmount: number | null;
  maxAmount: number | null;
  sort: PaymentsIndexSortKey;
  dir: SortDirection;
  page: number;
};

/** One recorded payment (ADR 0045), with the Owner of the Event it was paid on. */
export type PaymentIndexRow = {
  id: string;
  eventId: string;
  eventTitle: string;
  ownerName: string;
  ownerEmail: string | null;
  /** Shekels. */
  amount: number;
  method: BillingPaymentMethod;
  kind: BillingPaymentKind;
  /** The אסמכתה the Operator entered, if any. */
  reference: string | null;
  occurredAt: string;
};

export type PaymentsIndexPage = {
  rows: PaymentIndexRow[];
  /** Payments matching the search and filters, across every page. */
  totalRows: number;
  /** Shekels, across every matching payment rather than just this page. */
  totalAmount: number;
  /** Every payment in scope, before search and filters. */
  totalPayments: number;
  /** The years the year filter offers, newest first. */
  years: string[];
  page: number;
  pageSize: number;
  pageCount: number;
};

export type EventIdentity = {
  id: string;
  title: string;
  status: 'published' | 'draft';
  eventTypeName: string;
  eventDate: string | null;
  daysFromToday: number | null;
  locationName: string | null;
  ceremonyTime: string | null;
  receptionTime: string | null;
  shortCode: string;
  canCreateSchedules: boolean;
  /** False on a Plan without Call Rounds (ADR 0034), so none can be planned. */
  planIncludesCalls: boolean;
  /** The commercial state - see `@/features/billing`. `canCreateSchedules` derives from it. */
  billingStatus: EventBillingStatus;
  /** False under an SMS Fallback Opt-out (CONTEXT.md): the Owner asked for WhatsApp only. */
  smsFallbackEnabled: boolean;
  /** Which Message Plan the Event sends on (ADR 0053). */
  messagePlan: MessagePlan;
  onboardingStep: string | null;
  createdAt: string;
  /** The account the event belongs to - the identity an Operator impersonates. */
  ownerId: string;
  owner: { name: string; email: string | null; phone: string | null };
  collaborators: { id: string; name: string; email: string | null }[];
  hostNames: string[];
  /** Free-text "parents" side of each host, e.g. "Mr. and Mrs. Cohen" */
  parentNames: string[];
};

export type EventRouteState = {
  status: 'published' | 'draft';
  canCreateSchedules: boolean;
};

export type EventGuestSummary = {
  guestRecords: number;
  actualGuests: number;
  groups: number;
  confirmed: number;
  declined: number;
  pending: number;
  provenance: { label: string; confirmed: number; declined: number; total: number }[];
  unusablePhones: { id: string; name: string; groupName: string | null; phone: string | null }[];
};

export type EventWorkspaceSignal = {
  id: string;
  kind: SignalKind;
  headline: string;
  detail: string;
  href: string;
};

export type EventTimelineDelivery = {
  id: string;
  guestId: string;
  guestName: string;
  guestPhone: string | null;
  status: string;
  errorMessage: string | null;
  errorCode: number | null;
  createdAt: string;
  sentAt: string | null;
  triggeredBy: string | null;
  /** The channel of the attempt that decided the delivery's status */
  channel: string | null;
  /** Whether an SMS attempt exists - a failed delivery with one is no longer actionable */
  hasSmsAttempt: boolean;
  /** Whether an Operator recorded a Hand Delivery on it (ADR 0052) */
  handDelivered: boolean;
  /** Why nothing was sent, while status is not_sent (message_deliveries.not_sent_reason) */
  notSentReason: string | null;
};

export type EventTimelineRow = {
  id: string;
  kind: 'message' | 'call';
  /** The schedule type's catalog key */
  scheduleTypeKey: string;
  title: string;
  status: 'planned' | 'sent' | 'cancelled' | 'in_progress' | 'completed';
  /** Null for an Undated Schedule, which the Owner has not dated yet (ADR 0029). */
  scheduledDate: string | null;
  /** Israel wall clock of the Due Time, derived - there is no stored clock face. */
  scheduledTime: string | null;
  sentAt: string | null;
  targetStatus: string | null;
  channel: string | null;
  audienceCount: number;
  roundId: string | null;
  roundStartedAt: string | null;
  roundCompletedAt: string | null;
  calledCount: number;
  roundGuestCount: number;
  notesCount: number;
  deliveries: EventTimelineDelivery[];
  /** Whether an Operator may still change the Due Time (see dueTimeRejection). */
  dueTimeEditable: boolean;
  /** Whether an Operator may send it now, outside the Send Window too (see sendNowRejection). */
  sendableNow: boolean;
  /** Whether this is an Initial Invitation that can still become a Confirmation. */
  convertible: boolean;
  /** Whether this Schedule can still be deleted (see deletionRejection). */
  deletable: boolean;
  /** Whether, once converted, it would send as a follow-up round (a Confirmation is due before it). */
  convertsToFollowUp: boolean;
  /** Titles of the Confirmations converting it would narrow to pending guests. Empty unless convertible. */
  convertNarrows: string[];
};

/**
 * One item of planned work in the Operations queue. A call plan and a message
 * schedule are the same row shape deliberately: they are both `schedules` rows
 * with `status IS NULL`, and the queue's job is to show them in one chronology.
 * What differs is weight, which is the component's business, not this type's.
 */
export type PlannedWorkRow = {
  id: string;
  /** Derived from the schedule type's execution_kind, never from the title. */
  kind: 'call' | 'message';
  eventId: string;
  eventTitle: string;
  /**
   * Catalog name plus a positional index when the event has more than one of
   * that type, matching what the Owner sees in their own app. `schedules` has
   * no label column - see docs/design/back-office-operations-brief.md 3.10.
   */
  title: string;
  /** The supporting line: who it targets, or how it sends itself */
  detail: string;
  scheduledDate: string;
  /** `HH:MM:SS` from its own column, or null. Never parsed out of scheduledDate. */
  /** Israel wall clock of the Due Time, derived - there is no stored clock face. */
  scheduledTime: string;
  /**
   * How late, in the Overview's own vocabulary ("7 days late", "3 hours late",
   * "Overdue" under the hour), or null when the row is not overdue. A row that
   * passed ten minutes ago must not claim to be a day late.
   */
  lateBy: string | null;
  /** Guest Records this row targets, for the confirm dialogs' recipient counts. */
  audienceCount: number;
  /** "92 pending records" - the unit is always named, never a bare number. */
  audienceLabel: string;
  /** "WhatsApp" / "SMS" for a message row, null for a call plan. */
  channel: string | null;
};

export type PlannedWorkGroup = {
  key: string;
  label: string;
  /** Pinned above the dated groups and the only group that takes colour. */
  isOverdue: boolean;
  rows: PlannedWorkRow[];
};

/**
 * The Operations queue. Counts are two buckets that partition the rows exactly,
 * so the strip always sums to what is on screen - overdue is a property of a
 * row, not a third bucket. See brief 3.9.
 */
export type PlannedWorkQueue = {
  groups: PlannedWorkGroup[];
  callRounds: number;
  messages: number;
};

/** One pickable day in the Overview's Call Rounds band. */
export type CallRoundDay = {
  /** Israel calendar date, YYYY-MM-DD */
  key: string;
  /** The chip: "היום", "מחר", "מחרתיים", then "יום ה׳ 16.10" */
  label: string;
  /** "יום שישי, 16 באוקטובר" */
  fullLabel: string;
  /** Reads after "אין סבבי שיחות": "היום", "מחר", "ביום שישי, 16 באוקטובר" */
  phrase: string;
};

/** Same words as the event timeline's call rows. */
export type CallRoundStatus = 'planned' | 'in_progress' | 'completed';

/**
 * A call plan (a `schedules` row whose type is a phone call) dated inside the
 * Overview's window, with the round started from it if there is one.
 */
export type OverviewCallRound = {
  /** The plan's schedule id */
  id: string;
  eventId: string;
  eventTitle: string;
  /** Catalog name plus positional index, matching the Owner's label */
  title: string;
  /** The `CallRoundDay` key it falls on */
  day: string;
  /** Israel wall clock of the Due Time */
  scheduledTime: string;
  status: CallRoundStatus;
  /** Not started and its Due Time has passed */
  late: boolean;
  /**
   * Open, and planned for a day before today: carried to today until it is complete
   * (ADR 0062). The day it started, "8.12"; null on any other round.
   */
  startedOn: string | null;
  /** Open after its Event has passed - still shown, so it can be finished */
  eventPassed: boolean;
  /** Who it targets, or how far the round has got */
  detail: string;
  /** The plan's Start button on the event page, or the round's calling surface */
  href: string;
};

export type OverviewCallRounds = {
  days: CallRoundDay[];
  /** Due Time order across every day */
  rounds: OverviewCallRound[];
};

/**
 * A directory, not a scoreboard - see docs/design/back-office-users-brief.md
 * section 3. Most rows are partly empty and that is ordinary, not a defect, so
 * nothing here is a completeness score or a judgement about the User.
 */
export type UserRow = {
  id: string;
  /** null when the profile has no full_name - the email (or phone) becomes the primary line instead. */
  fullName: string | null;
  /** null for a phone sign-in, which never gives one. */
  email: string | null;
  phone: string | null;
  isAdmin: boolean;
  isTestAccount: boolean;
  /** Events where this User is the creator, draft and published alike. */
  ownedEvents: number;
  /** Non-creator collaborations - an Owner on someone else's Event. */
  sharedEvents: number;
  createdAt: string;
};

export type UsersIndexFilters = {
  q: string;
  page: number;
};

export type UsersIndexPage = {
  rows: UserRow[];
  totalRows: number;
  page: number;
  pageSize: number;
  pageCount: number;
  /** Every User the toggle currently shows, unfiltered - the "N users" headline. */
  totalUsers: number;
  /** profiles.is_test_account = true, regardless of the toggle - drives the hidden-accounts footer. */
  testAccountsTotal: number;
};

export type UserOwnedEvent = {
  id: string;
  title: string;
  eventDate: string | null;
  status: 'published' | 'draft';
};

export type UserSharedEvent = {
  id: string;
  title: string;
};

export type UserDetail = {
  id: string;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  isAdmin: boolean;
  isTestAccount: boolean;
  createdAt: string;
  /**
   * `profiles.initial_setup_complete`, labelled honestly. Set unconditionally
   * the moment the setup form is submitted, even with a null phone number, so
   * it means "passed through setup" and never "profile complete" - see the
   * brief section 4. Never render it as a completeness signal.
   */
  onboardingFinished: boolean;
  ownedEvents: UserOwnedEvent[];
  sharedEvents: UserSharedEvent[];
};

/** The Back Office view of an Event's Record Package (ADR 0027). */
export type EventRecordPackageView = {
  billingStatus: EventBillingStatus;
  /** Null when no payment was recorded yet. */
  package: RecordPackage | null;
  /** What the automatic rule would give, shown beside an override. */
  automaticBonus: number;
  used: number;
  /** Guest Records with no phone, which the package does not count (ADR 0033). */
  uncounted: number;
  /** Guest Records with a Dead Number or a Wrong Person, not counted either (ADR 0061). */
  badNumbers: number;
  left: number;
  over: number;
  /** The Plan of the latest records payment: what the Owner sees as their package's channel. */
  channel: RecordPackageChannel | null;
  /** Schedules bought beyond the Plan, all payments together (ADR 0045). */
  extraSchedules: number;
  payments: (EventPayment & { recordedBy: string | null })[];
};

export type MomentsVideoState = 'in-progress' | 'ready' | 'off';

/** A Save the Date Video in the Back Office list */
export interface MomentsVideoRow {
  id: string;
  brideName: string;
  groomName: string;
  /** YYYY-MM-DD */
  weddingDate: string;
  style: MomentsStyleId;
  publishedAt: string | null;
  disabledAt: string | null;
  /** Null again once the file is replaced: they do not have the new one */
  musicDownloadedAt: string | null;
  noMusicDownloadedAt: string | null;
}

/** An uploaded file; the size is null when storage would not say */
export interface MomentsVideoFile {
  bytes: number | null;
}

export interface MomentsVideoDetail extends MomentsVideoRow {
  phone: string;
  /** The couple's Delivery Page, as a full address */
  link: string;
  music: MomentsVideoFile | null;
  noMusic: MomentsVideoFile | null;
  /** A short-lived link to the still */
  posterUrl: string | null;
}
