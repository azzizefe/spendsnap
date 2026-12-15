import type { AuthError, Session, User } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { isSupabaseConfigured, supabase } from './supabase';

type AuthResult = { error?: string; needsConfirmation?: boolean };

type AuthStore = {
  /** Whether cloud sync is available at all (a Supabase project is configured). */
  configured: boolean;
  user: User | null;
  /** True until the saved session has been read from storage. */
  loading: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthStore | null>(null);

const NOT_CONFIGURED = 'Cloud sync is not set up for this build.';

/** Turns Supabase auth errors into messages that say what to do next. */
function describeError(error: AuthError): string {
  switch (error.code) {
    case 'email_not_confirmed':
      return 'Your email is not confirmed yet. Open the link in the email we sent you (check spam too), then sign in again.';
    case 'invalid_credentials':
      return 'Wrong email or password.';
    case 'user_already_exists':
      return 'An account with this email already exists. Sign in instead.';
    case 'over_email_send_rate_limit':
      return 'We could not send the confirmation email right now: the hourly email limit was reached. Please try again later.';
    case 'over_request_rate_limit':
      return 'Too many attempts. Please wait a minute and try again.';
    case 'weak_password':
      return 'Please choose a stronger password.';
    default:
      return error.message;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setLoading(false));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) return { error: NOT_CONFIGURED };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? { error: describeError(error) } : {};
  }, []);

  const signUp = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) return { error: NOT_CONFIGURED };
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { error: describeError(error) };
    // Supabase answers a sign-up for an existing email with a user that has no identities.
    if (data.user && data.user.identities?.length === 0) {
      return { error: 'An account with this email already exists. Sign in instead.' };
    }
    // New Supabase projects confirm email addresses by default: no session until then.
    return data.session ? {} : { needsConfirmation: true };
  }, []);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
  }, []);

  const value = useMemo(
    () => ({
      configured: isSupabaseConfigured,
      user: session?.user ?? null,
      loading,
      signIn,
      signUp,
      signOut,
    }),
    [session, loading, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthStore {
  const store = useContext(AuthContext);
  if (!store) throw new Error('useAuth must be used inside <AuthProvider>');
  return store;
}
