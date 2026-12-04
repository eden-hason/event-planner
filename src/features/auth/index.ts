// Actions (server-only)
export {
  logout,
  sendOtp,
  verifyOtp,
  completeProfile,
  tryWithoutSigningUp,
  signInWithGoogle,
  switchSignInMethod,
  updateUserProfile,
  saveAvatarUrl,
} from './actions';

// Components
export { VisitorDroppedDialog } from './components/visitor-dropped-dialog';
export {
  SaveEventProvider,
  useSaveEvent,
  useSaveGatedClick,
} from './components/save-event-provider';
export { SaveEventPage } from './components/save-event-page';
export { OtherMethodPrompt } from './components/other-method-prompt';

// Utils
export {
  hasDestination,
  isVisitor,
  parseSaveReason,
  safeReturnPath,
  savePageHref,
  SAVE_REQUIRED,
} from './utils/visitor';
export type { SaveReason } from './utils/visitor';
export type { SignInMethod } from './utils/sign-in-method';

// Schemas/Types
export type { User, ProfileData } from './schemas';

// Note: getCurrentUser and getUserProfile are exported from '@/features/auth/queries'
// to avoid importing server-only code into client components
