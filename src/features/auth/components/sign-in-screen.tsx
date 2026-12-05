'use client';

import {
  startTransition,
  useActionState,
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { formatPhone, toE164 } from '@/lib/phone';
import { cn } from '@/lib/utils';
import { GoogleIcon, WhatsAppIcon } from '@/components/icons';
import {
  FlowCircleButton,
  FlowError,
  FlowField,
  FlowHeading,
  FlowLogo,
  FlowPill,
  FlowSurface,
} from '@/components/flow/flow-ui';
import {
  completeProfile,
  sendOtp,
  signInWithGoogle,
  tryWithoutSigningUp,
  verifyOtp,
} from '../actions';
import { isRedirectError } from '../utils/redirect';
import type { SignInMethod } from '../utils/sign-in-method';
import { LastUsedBadge } from './last-used-badge';
import { OpenInBrowserButton } from './open-in-browser-button';
import { OtherMethodPrompt } from './other-method-prompt';
import { OtpCodeInput } from './otp-code-input';

/**
 * The one front door (ADR 0059): every way into Kululu meets this screen.
 *
 * It opens on the choice - WhatsApp (the code arrives there, ADR 0043) as the
 * filled primary, Google outlined, and a quieter "Try without signing up" that
 * makes a Visitor on the spot. Phone and code are steps of their own with no
 * illustration, so the keyboard has room. A brand-new account ends on the
 * profile step (ADR 0060) before going on to wherever it was heading.
 *
 * On a phone each step fills the screen with its action pinned to the bottom;
 * on desktop the same steps sit in one centred panel on the brand wash.
 */

type Step = 'choose' | 'phone' | 'otp' | 'profile';

const RESEND_SECONDS = 60;

export function SignInScreen({
  next,
  offerTryWithout,
  holdsUnsavedEvent = false,
  inAppBrowser = null,
  lastMethod,
  startAt = 'choose',
  profile,
  usedMethod,
}: {
  /** Where the sign-in goes on to; the profile step carries it along. */
  next?: string;
  /**
   * Off when the screen was reached on the way to somewhere a Visitor cannot
   * go, such as a Co-planner Link (ADR 0059).
   */
  offerTryWithout: boolean;
  /** A Visitor with an Event: signing in here discards it, so they are told. */
  holdsUnsavedEvent?: boolean;
  /** Google refuses an app's own browser, so its button leads out instead. */
  inAppBrowser?: 'android' | 'ios' | 'other' | null;
  /** The method this device last signed in with, marked on its button. */
  lastMethod?: SignInMethod;
  startAt?: Step;
  /** What the profile step opens with: Google's name, the signed-in phone. */
  profile?: { fullName: string; phone: string };
  /**
   * Set only for a brand-new account with nothing yet and nowhere particular
   * to go: it may be an Owner who opened their Event with the other method
   * (backlog 0029), so the profile step offers that one.
   */
  usedMethod?: SignInMethod;
}) {
  const [step, setStep] = useState<Step>(startAt);
  const [direction, setDirection] = useState<1 | -1>(1);
  // Held here, not in PhoneSteps: the keyed step frame below remounts it
  // between the phone and code steps, and the code step posts this number.
  const [localPhone, setLocalPhone] = useState('');

  const go = useCallback((to: Step, dir: 1 | -1 = 1) => {
    setDirection(dir);
    setStep(to);
  }, []);

  return (
    <FlowSurface>
      <header className="flex h-[60px] shrink-0 items-center px-5 md:h-16 md:px-8">
        <FlowLogo />
      </header>

      <main className="flex flex-1 flex-col md:items-center md:justify-center md:px-6 md:py-10">
        <div
          key={step}
          className={cn(
            'flex w-full flex-1 flex-col md:max-w-[440px] md:flex-none md:rounded-[28px] md:border md:border-[var(--kt-border)] md:bg-[var(--kt-card)] md:p-8 md:shadow-[var(--kt-card-shadow)]',
            direction > 0
              ? 'animate-[kt-enter-fwd_0.4s_cubic-bezier(0.16,1,0.3,1)_both]'
              : 'animate-[kt-enter-back_0.4s_cubic-bezier(0.16,1,0.3,1)_both]',
          )}
        >
          {step === 'choose' && (
            <ChooseStep
              next={next}
              offerTryWithout={offerTryWithout}
              holdsUnsavedEvent={holdsUnsavedEvent}
              inAppBrowser={inAppBrowser}
              lastMethod={lastMethod}
              onPhone={() => go('phone')}
            />
          )}
          {(step === 'phone' || step === 'otp') && (
            <PhoneSteps
              next={next}
              step={step}
              onStep={go}
              canGoBack={startAt === 'choose'}
              localPhone={localPhone}
              onLocalPhoneChange={setLocalPhone}
            />
          )}
          {step === 'profile' && (
            <ProfileStep next={next} profile={profile} usedMethod={usedMethod} />
          )}
        </div>
      </main>
    </FlowSurface>
  );
}

/**
 * A step's frame: an optional back button, the body, and the actions - pinned
 * to the bottom of the screen on a phone, under the body in the desktop panel.
 */
function StepFrame({
  onBack,
  children,
  actions,
  center = false,
}: {
  onBack?: () => void;
  children: ReactNode;
  actions: ReactNode;
  /** Centre the body in the space above the actions (the choose step). */
  center?: boolean;
}) {
  const t = useTranslations('auth.signIn');
  return (
    <>
      {onBack && (
        <div className="flex h-14 shrink-0 items-center px-5 pt-2 md:h-auto md:px-0 md:pt-0 md:pb-4">
          <FlowCircleButton icon="back" label={t('back')} onClick={onBack} />
        </div>
      )}
      <div
        className={cn(
          'flex flex-col gap-7 px-6 pt-5 md:px-0 md:pt-0',
          center && 'flex-1 justify-center pt-0 md:flex-none',
        )}
      >
        {children}
      </div>
      <div
        className={cn(
          'flex flex-col gap-3.5 px-5 pt-5 pb-7 md:px-0 md:pt-7 md:pb-0',
          !center && 'mt-auto md:mt-0',
        )}
      >
        {actions}
      </div>
    </>
  );
}

function ChooseStep({
  next,
  offerTryWithout,
  holdsUnsavedEvent,
  inAppBrowser,
  lastMethod,
  onPhone,
}: {
  next?: string;
  offerTryWithout: boolean;
  holdsUnsavedEvent: boolean;
  inAppBrowser: 'android' | 'ios' | 'other' | null;
  lastMethod?: SignInMethod;
  onPhone: () => void;
}) {
  const t = useTranslations('auth.signIn');
  const tAuth = useTranslations('auth');
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [tryError, setTryError] = useState<string | null>(null);
  const [isGoogle, startGoogle] = useTransition();
  const [isTrying, startTrying] = useTransition();

  const handleGoogle = () => {
    setGoogleError(null);
    startGoogle(async () => {
      try {
        const result = await signInWithGoogle(next);
        if (result && !result.success) {
          setGoogleError(result.message || tAuth('googleLoginFailed'));
        }
      } catch (error) {
        // Leaving for Google surfaces here as a thrown NEXT_REDIRECT.
        if (isRedirectError(error)) return;
        setGoogleError(tAuth('googleLoginFailed'));
      }
    });
  };

  const handleTryWithout = () => {
    setTryError(null);
    startTrying(async () => {
      try {
        const result = await tryWithoutSigningUp();
        if (result && !result.success) setTryError(result.message);
      } catch (error) {
        if (isRedirectError(error)) return;
        setTryError(tAuth('googleLoginFailed'));
      }
    });
  };

  return (
    <StepFrame
      center
      actions={
        <>
          {holdsUnsavedEvent && (
            <p className="rounded-2xl border border-[var(--kt-danger-border)] bg-[var(--kt-danger-soft)] px-4 py-3 text-sm leading-relaxed text-pretty text-[var(--kt-ink-muted)]">
              {t('unsavedWarning')}
            </p>
          )}
          <FlowPill onClick={onPhone}>
            <WhatsAppIcon />
            <span>{t('whatsApp')}</span>
            {lastMethod === 'phone' && <LastUsedBadge />}
          </FlowPill>

          {inAppBrowser ? (
            <div className="relative flex flex-col gap-2.5">
              <OpenInBrowserButton platform={inAppBrowser} />
              {lastMethod === 'google' && <LastUsedBadge />}
            </div>
          ) : (
            <>
              <FlowPill variant="outline" onClick={handleGoogle} pending={isGoogle}>
                <GoogleIcon />
                <span>{t('google')}</span>
                {lastMethod === 'google' && <LastUsedBadge />}
              </FlowPill>
              {googleError && <FlowError>{googleError}</FlowError>}
            </>
          )}

          {offerTryWithout && (
            <div className="flex flex-col items-center">
              <FlowPill
                variant="text"
                onClick={handleTryWithout}
                disabled={isTrying}
              >
                {isTrying ? t('starting') : t('tryWithout')}
              </FlowPill>
              {tryError && <FlowError>{tryError}</FlowError>}
            </div>
          )}

          <p className="text-center text-xs leading-normal text-[var(--kt-ink-faint)]">
            {t.rich('terms', {
              terms: (chunks) => (
                <Link href="/terms" className="text-[var(--kt-ink-muted)] underline">
                  {chunks}
                </Link>
              ),
              privacy: (chunks) => (
                <Link href="/privacy" className="text-[var(--kt-ink-muted)] underline">
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </>
      }
    >
      <FlowHeading center title={t('title')} subtitle={t('subtitle')} />
    </StepFrame>
  );
}

function PhoneSteps({
  next,
  step,
  onStep,
  canGoBack,
  localPhone,
  onLocalPhoneChange,
}: {
  next?: string;
  step: 'phone' | 'otp';
  onStep: (step: Step, dir?: 1 | -1) => void;
  /** False when the screen opened straight on the phone (`method=phone`). */
  canGoBack: boolean;
  /** The number as typed; lives in SignInScreen so it survives the remount. */
  localPhone: string;
  onLocalPhoneChange: (value: string) => void;
}) {
  const t = useTranslations('auth.signIn');
  const e164Phone = toE164(localPhone) ?? '';
  const [invalidPhone, setInvalidPhone] = useState(false);
  const [otp, setOtp] = useState('');
  // This component remounts on each step, and the code step is only reached
  // once a code went out, so it opens with the countdown running.
  const [resendCooldown, setResendCooldown] = useState(step === 'otp' ? RESEND_SECONDS : 0);
  const otpInputRef = useRef<HTMLInputElement>(null);
  const otpFormRef = useRef<HTMLFormElement>(null);

  const [sendState, sendAction, isSending] = useActionState(sendOtp, {
    success: false,
    message: '',
  });
  const [verifyState, verifyAction, isVerifying] = useActionState(verifyOtp, {
    success: false,
    message: '',
  });

  // A code that went out moves them on to typing it.
  const prevSendSuccess = useRef(false);
  useEffect(() => {
    if (sendState.success && !prevSendSuccess.current) onStep('otp');
    prevSendSuccess.current = sendState.success;
  }, [sendState.success, onStep]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => setResendCooldown((n) => n - 1), 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (step === 'otp') otpInputRef.current?.focus();
  }, [step]);

  // No button on the code step: the sixth digit sends it.
  const submittedCode = useRef('');
  useEffect(() => {
    if (otp.length === 6 && submittedCode.current !== otp && !isVerifying) {
      submittedCode.current = otp;
      otpFormRef.current?.requestSubmit();
    }
  }, [otp, isVerifying]);

  const handleSend = (formData: FormData) => {
    // Supabase wants E.164; a number that does not parse cannot be sent to.
    if (!e164Phone) {
      setInvalidPhone(true);
      return;
    }
    formData.set('phone', e164Phone);
    sendAction(formData);
  };

  const handleResend = () => {
    if (resendCooldown > 0) return;
    const formData = new FormData();
    formData.set('phone', e164Phone);
    prevSendSuccess.current = true;
    startTransition(() => sendAction(formData));
    setResendCooldown(RESEND_SECONDS);
  };

  const backToPhone = () => {
    setOtp('');
    submittedCode.current = '';
    prevSendSuccess.current = false;
    onStep('phone', -1);
  };

  if (step === 'phone') {
    return (
      <form action={handleSend} className="contents">
        <StepFrame
          onBack={canGoBack ? () => onStep('choose', -1) : undefined}
          actions={
            <FlowPill type="submit" pending={isSending}>
              {!isSending && <WhatsAppIcon />}
              <span>{isSending ? t('sending') : t('sendCode')}</span>
            </FlowPill>
          }
        >
          <FlowHeading title={t('phoneTitle')} subtitle={t('phoneSubtitle')} />
          <div className="flex flex-col gap-2">
            <FlowField
              id="phone"
              label={t('phoneLabel')}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              autoFocus
              required
              dir="ltr"
              value={localPhone}
              invalid={invalidPhone}
              onChange={(e) => {
                setInvalidPhone(false);
                onLocalPhoneChange(e.target.value);
              }}
              placeholder="050-000-0000"
              className="text-left font-rubik"
              prefix={
                <span
                  dir="ltr"
                  className="flex h-full items-center border-e border-[var(--kt-border)] px-3.5 text-base font-semibold md:px-3 md:text-sm text-[var(--kt-ink-muted)] rtl:order-last rtl:border-e-0 rtl:border-s"
                >
                  +972
                </span>
              }
            />
            {invalidPhone && <FlowError>{t('phoneInvalid')}</FlowError>}
            {sendState.message && !sendState.success && (
              <FlowError>{sendState.message}</FlowError>
            )}
          </div>
        </StepFrame>
      </form>
    );
  }

  const minutes = Math.floor(resendCooldown / 60);
  const seconds = String(resendCooldown % 60).padStart(2, '0');

  return (
    <form ref={otpFormRef} action={verifyAction} className="contents">
      <input type="hidden" name="phone" value={e164Phone} />
      {next && <input type="hidden" name="next" value={next} />}
      <StepFrame
        onBack={backToPhone}
        actions={
          <div className="flex flex-col items-center gap-1">
            {resendCooldown > 0 ? (
              <span className="text-sm text-[var(--kt-ink-faint)]">
                {t('resendIn', { time: `${minutes}:${seconds}` })}
              </span>
            ) : null}
            <FlowPill variant="text" onClick={backToPhone} className="h-10 text-[15px]">
              {t('changeNumber')}
            </FlowPill>
          </div>
        }
      >
        <FlowHeading
          title={t.rich('codeTitle', {
            number: formatPhone(e164Phone),
            phone: (chunks) => <bdi dir="ltr">{chunks}</bdi>,
          })}
          subtitle={t('codeSubtitle')}
        />
        <div className="flex flex-col gap-3">
          <OtpCodeInput
            value={otp}
            onChange={(value) => {
              if (value.length < 6) submittedCode.current = '';
              setOtp(value);
            }}
            label={t('codeLabel')}
            inputRef={otpInputRef}
            invalid={!isVerifying && !!verifyState.message && !verifyState.success && otp.length === 6}
          />
          {isVerifying && (
            <p className="text-center text-sm text-[var(--kt-ink-faint)]">{t('verifying')}</p>
          )}
          {verifyState.message && !verifyState.success && !isVerifying && (
            <FlowError>{verifyState.message}</FlowError>
          )}
          {resendCooldown <= 0 && (
            <p className="text-center text-sm text-[var(--kt-ink-faint)]">
              {t('notReceived')}{' '}
              <button
                type="button"
                onClick={handleResend}
                disabled={isSending}
                className="cursor-pointer font-bold text-[var(--kt-brand-text)] hover:underline hover:underline-offset-4"
              >
                {isSending ? t('sending') : t('resend')}
              </button>
            </p>
          )}
        </div>
      </StepFrame>
    </form>
  );
}

function ProfileStep({
  next,
  profile,
  usedMethod,
}: {
  next?: string;
  profile?: { fullName: string; phone: string };
  usedMethod?: SignInMethod;
}) {
  const t = useTranslations('auth.signIn.profile');
  const tSignIn = useTranslations('auth.signIn');
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [state, action, isSaving] = useActionState(completeProfile, {
    success: false,
    message: '',
  });

  // The name is what everything is addressed to; the phone never blocks.
  const ready = !!fullName.trim();
  const phoneInvalid = !state.success && state.message === 'phoneInvalid';

  return (
    <form action={action} className="contents">
      {next && <input type="hidden" name="next" value={next} />}
      <StepFrame
        actions={
          <>
            <FlowPill type="submit" disabled={!ready} pending={isSaving}>
              {t('continue')}
            </FlowPill>
            {usedMethod && <OtherMethodPrompt usedMethod={usedMethod} />}
          </>
        }
      >
        <FlowHeading title={t('title')} subtitle={t('subtitle')} />
        <div className="flex flex-col gap-5">
          <FlowField
            id="full_name"
            name="full_name"
            label={t('nameLabel')}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={t('namePlaceholder')}
            autoComplete="name"
            required
          />
          <FlowField
            id="phone_number"
            name="phone_number"
            label={t('phoneLabel')}
            optional={t('optional')}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^0-9 +-]/g, ''))}
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            placeholder="050-000-0000"
            className="text-left font-rubik"
            invalid={phoneInvalid}
            hint={t('phoneHelp')}
          />
          {phoneInvalid && <FlowError>{tSignIn('phoneInvalid')}</FlowError>}
          {!state.success && state.message && !phoneInvalid && state.message !== 'nameRequired' && (
            <FlowError>{state.message}</FlowError>
          )}
        </div>
      </StepFrame>
    </form>
  );
}
