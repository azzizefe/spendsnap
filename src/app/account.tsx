import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { useExpenses } from '@/lib/expense-store';

type Mode = 'signIn' | 'signUp';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 6;

export default function AccountScreen() {
  const { configured, user, loading } = useAuth();

  return (
    <ThemedView style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {!configured ? (
            <NotConfigured />
          ) : loading ? (
            <ActivityIndicator />
          ) : user ? (
            <SignedIn email={user.email ?? ''} />
          ) : (
            <AuthForm />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

function NotConfigured() {
  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="smallBold">Cloud sync is off</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        This build has no Supabase project configured, so expenses are kept on this device only.
        Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to a .env file to
        turn on accounts and sync.
      </ThemedText>
    </ThemedView>
  );
}

function AuthForm() {
  const { signIn, signUp } = useAuth();
  const colors = useTheme();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const inputStyle = [
    styles.input,
    { color: colors.text, backgroundColor: colors.backgroundElement },
  ];

  async function submit() {
    const trimmed = email.trim();
    setInfo(null);
    if (!EMAIL_PATTERN.test(trimmed)) return setError('Please enter a valid email address.');
    if (password.length < MIN_PASSWORD) {
      return setError(`Password must be at least ${MIN_PASSWORD} characters.`);
    }
    setError(null);
    setBusy(true);
    const result = mode === 'signIn' ? await signIn(trimmed, password) : await signUp(trimmed, password);
    setBusy(false);
    if (result.error) setError(result.error);
    else if (result.needsConfirmation) {
      setInfo('Almost done! We sent a confirmation link to your email (check spam too). Open it, then sign in here.');
      setMode('signIn');
    }
  }

  return (
    <>
      <View style={styles.header}>
        <ThemedText type="subtitle">{mode === 'signIn' ? 'Sign in' : 'Create account'}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Sign in to back up your expenses and see them on every device.
        </ThemedText>
      </View>

      <View style={styles.field}>
        <ThemedText type="smallBold">Email</ThemedText>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          placeholderTextColor={colors.textSecondary}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          style={inputStyle}
        />
      </View>

      <View style={styles.field}>
        <ThemedText type="smallBold">Password</ThemedText>
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder={`At least ${MIN_PASSWORD} characters`}
          placeholderTextColor={colors.textSecondary}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
          textContentType={mode === 'signIn' ? 'password' : 'newPassword'}
          onSubmitEditing={submit}
          style={inputStyle}
        />
      </View>

      {error && (
        <ThemedText type="small" style={{ color: colors.danger }} accessibilityRole="alert">
          {error}
        </ThemedText>
      )}
      {info && (
        <ThemedText type="small" themeColor="textSecondary" accessibilityRole="alert">
          {info}
        </ThemedText>
      )}

      <PrimaryButton
        label={mode === 'signIn' ? 'Sign in' : 'Create account'}
        onPress={submit}
        busy={busy}
      />

      <Pressable
        onPress={() => {
          setMode(mode === 'signIn' ? 'signUp' : 'signIn');
          setError(null);
          setInfo(null);
        }}
        accessibilityRole="button"
        style={styles.switchMode}>
        <ThemedText type="small" style={{ color: colors.tint }}>
          {mode === 'signIn' ? 'New here? Create an account' : 'Already have an account? Sign in'}
        </ThemedText>
      </Pressable>
    </>
  );
}

function SignedIn({ email }: { email: string }) {
  const { signOut } = useAuth();
  const { expenses, syncing, syncError, countDeviceExpenses, moveDeviceExpensesToAccount } =
    useExpenses();
  const colors = useTheme();
  const [deviceCount, setDeviceCount] = useState(0);
  const [moving, setMoving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    countDeviceExpenses().then(setDeviceCount);
  }, [countDeviceExpenses]);

  async function moveToAccount() {
    setMoving(true);
    try {
      const moved = await moveDeviceExpensesToAccount();
      setDeviceCount(0);
      setMessage(`Moved ${moved} expense${moved === 1 ? '' : 's'} to your account.`);
    } catch (error) {
      setMessage(`Could not move expenses: ${(error as Error).message}`);
    } finally {
      setMoving(false);
    }
  }

  return (
    <>
      <View style={styles.header}>
        <ThemedText type="subtitle">Account</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {email}
        </ThemedText>
      </View>

      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="smallBold">☁️ Cloud sync is on</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {syncing
            ? 'Syncing…'
            : `${expenses.length} expense${expenses.length === 1 ? '' : 's'} saved to your account.`}
        </ThemedText>
        {syncError && (
          <ThemedText type="small" style={{ color: colors.danger }}>
            {syncError}
          </ThemedText>
        )}
      </ThemedView>

      {deviceCount > 0 && (
        <ThemedView type="backgroundElement" style={styles.card}>
          <ThemedText type="smallBold">
            {deviceCount} expense{deviceCount === 1 ? '' : 's'} on this device
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            These were added before you signed in. Move them to your account to keep them backed up.
          </ThemedText>
          <PrimaryButton label="Move to my account" onPress={moveToAccount} busy={moving} />
        </ThemedView>
      )}

      {message && (
        <ThemedText type="small" themeColor="textSecondary">
          {message}
        </ThemedText>
      )}

      <Pressable
        onPress={signOut}
        accessibilityRole="button"
        style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}>
        <ThemedText type="small" style={{ color: colors.danger }}>
          Sign out
        </ThemedText>
      </Pressable>
    </>
  );
}

function PrimaryButton({
  label,
  onPress,
  busy,
}: {
  label: string;
  onPress: () => void;
  busy: boolean;
}) {
  const colors = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityState={{ busy }}
      style={({ pressed }) => [
        styles.primaryButton,
        { backgroundColor: colors.tint },
        (pressed || busy) && styles.pressed,
      ]}>
      {busy ? (
        <ActivityIndicator color={colors.onTint} />
      ) : (
        <ThemedText type="smallBold" style={{ color: colors.onTint }}>
          {label}
        </ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    padding: Spacing.three,
    gap: Spacing.four,
    paddingBottom: Spacing.six,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  header: { gap: Spacing.one },
  field: { gap: Spacing.two },
  input: {
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.one,
    fontSize: 16,
  },
  card: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two },
  primaryButton: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  switchMode: { alignItems: 'center', paddingVertical: Spacing.two },
  signOut: { alignItems: 'center', paddingVertical: Spacing.three },
  pressed: { opacity: 0.7 },
});
