// Components
export {
  GuestsPage,
  GuestForm,
  RsvpPill,
  RsvpDot,
  GuestImportFlow,
  GuestsDesktop,
} from './components';

// Actions (server-only)
export {
  upsertGuest,
  deleteGuest,
  importGuests,
  analyzeCsv,
  upsertGroup,
  deleteGroups,
  updateGroupMembers,
  type UpsertGuestState,
  type DeleteGuestState,
  type ImportGuestsState,
  type AnalyzeCsvMapping,
  type AnalyzeCsvResult,
  type AnalyzeCsvState,
  type UpsertGroupState,
  type DeleteGroupsState,
  type UpdateGroupMembersState,
} from './actions';

// Hooks (client)
export {
  type GuestSortKey,
} from './hooks';

// Utils
export {
  transformCsvRow,
  validateCsvRow,
  validateCsvRows,
  validateGuestData,
  normalizePhone,
  autoFixPhone,
  parseCSVFile,
  getSampleData,
  exportGuestsToIplan,
  rsvpPresentation,
  RSVP_STATUSES,
  RSVP_LABEL_NAMESPACE,
  DIETARY_PRESETS,
  findGuestIssues,
  isNumberProblem,
  stopsSending,
  toNumberProblemMap,
  type ValidatedRow,
  type FieldErrors,
  type ParsedCSV,
  type IplanScope,
  type RsvpStatus,
  type RsvpPresentation,
} from './utils';

// Schemas/Types
export {
  guestPhoneSchema,
  GuestAppSchema,
  GuestWithGroupAppSchema,
  GuestDbSchema,
  DbToAppTransformerSchema,
  GuestUpsertSchema,
  AppToDbTransformerSchema,
  GroupInfoSchema,
  GroupAppSchema,
  GroupWithGuestsAppSchema,
  GroupDbSchema,
  GroupDbToAppTransformerSchema,
  GroupUpsertSchema,
  GroupAppToDbTransformerSchema,
  ImportGuestSchema,
  normalizeSide,
  resolveImportErrorMessage,
  GROUP_ICONS,
  GROUP_SIDES,
  GROUP_SIDE_LABELS,
  IMPORT_ERROR_MESSAGES,
  type GuestApp,
  type GuestWithGroupApp,
  type GuestDb,
  type GuestUpsert,
  type GuestDbUpsert,
  type GroupInfo,
  type GroupApp,
  type GroupWithGuestsApp,
  type GroupDb,
  type GroupUpsert,
  type GroupDbUpsert,
  type GroupIcon,
  type GroupSide,
  type ImportGuestData,
} from './schemas';

// Types
export { NUMBER_PROBLEMS, type NumberProblem } from './types';

// Services: take their client as a parameter, so they carry no server-only import
export { loadNumberProblems } from './services/number-problems';

// Note: getEventGuests, getEventGuestsWithGroups, getEventGuestPhones,
// getEventGroups, and getEventGroupsWithGuests are exported from
// '@/features/guests/queries' to avoid importing server-only code into client
// components
