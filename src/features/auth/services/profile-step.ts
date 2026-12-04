import type { SupabaseClient } from '@supabase/supabase-js';
import { profileStepHref } from '../utils/profile-step';

/**
 * Where a sign-in goes next (ADR 0060). A new account answers its name and
 * phone once, at the end of sign-in, wherever it is heading - the Events Page,
 * or a co-planned Event through a Co-planner Link - so a profile that is not
 * set up yet goes by the profile step on its way to `next`.
 *
 * Takes the session's own client: the profile is the signed-in user's, and RLS
 * already limits the read to it.
 */
export async function pathAfterSignIn(
  supabase: SupabaseClient,
  userId: string,
  next: string,
): Promise<string> {
  const { data } = await supabase
    .from('profiles')
    .select('initial_setup_complete')
    .eq('id', userId)
    .maybeSingle();
  return data?.initial_setup_complete ? next : profileStepHref(next);
}
