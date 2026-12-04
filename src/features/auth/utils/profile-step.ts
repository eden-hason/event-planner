/**
 * The profile step is the sign-in screen itself, opened for an account that
 * is signed in but has no profile yet; `next` rides along so the step can go
 * on to wherever the sign-in was heading. The app's own front needs no `next`.
 */
export function profileStepHref(next: string): string {
  return next === '/app' ? '/login' : `/login?next=${encodeURIComponent(next)}`;
}
