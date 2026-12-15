import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExpenseRow } from '@/components/expense-row';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing, TopTabInset } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { useExpenses } from '@/lib/expense-store';
import { formatMoney, monthKey, todayISO } from '@/lib/format';
import { buildSampleExpenses } from '@/lib/sample-data';

export default function ExpensesScreen() {
  const { expenses, loaded, addMany, cloud, syncing, syncError, clearSyncError, refresh } =
    useExpenses();
  const { configured } = useAuth();
  const colors = useTheme();
  const [loadingSamples, setLoadingSamples] = useState(false);

  async function loadSamples() {
    setLoadingSamples(true);
    try {
      addMany(await buildSampleExpenses());
    } catch (e) {
      console.warn('Could not load sample expenses', e);
    } finally {
      setLoadingSamples(false);
    }
  }

  const monthTotal = useMemo(() => {
    const current = monthKey(todayISO());
    return expenses
      .filter((e) => monthKey(e.date) === current)
      .reduce((sum, e) => sum + e.amount, 0);
  }, [expenses]);

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <FlatList
          data={expenses}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ExpenseRow expense={item} />}
          contentContainerStyle={styles.list}
          refreshing={cloud ? syncing : undefined}
          onRefresh={cloud ? refresh : undefined}
          ItemSeparatorComponent={() => <View style={{ height: Spacing.two }} />}
          ListHeaderComponent={
            <View style={styles.header}>
              <View style={styles.headerRow}>
                <View style={styles.headerText}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Spent this month
                  </ThemedText>
                  <ThemedText type="subtitle">{formatMoney(monthTotal)}</ThemedText>
                </View>
                {configured && (
                  <Pressable
                    onPress={() => router.push('/account')}
                    accessibilityRole="button"
                    accessibilityLabel={cloud ? 'Account, cloud sync on' : 'Sign in to sync'}
                    style={({ pressed }) => [
                      styles.accountButton,
                      { backgroundColor: colors.backgroundElement },
                      pressed && styles.pressed,
                    ]}>
                    <ThemedText type="small">{cloud ? '☁️ Synced' : '👤 Sign in'}</ThemedText>
                  </Pressable>
                )}
              </View>
              {syncError && (
                <Pressable
                  onPress={clearSyncError}
                  accessibilityRole="alert"
                  accessibilityHint="Tap to dismiss"
                  style={[styles.errorBanner, { backgroundColor: colors.backgroundElement }]}>
                  <ThemedText type="small" style={{ color: colors.danger }}>
                    {syncError}
                  </ThemedText>
                </Pressable>
              )}
            </View>
          }
          ListEmptyComponent={
            loaded ? (
              <View style={styles.empty}>
                <ThemedText style={styles.emptyEmoji}>🧾</ThemedText>
                <ThemedText type="smallBold">No expenses yet</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
                  Tap + to add your first expense and snap a photo of the receipt.
                </ThemedText>
                <Pressable
                  onPress={loadSamples}
                  disabled={loadingSamples}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.sampleButton,
                    { backgroundColor: colors.backgroundElement },
                    (pressed || loadingSamples) && styles.pressed,
                  ]}>
                  <ThemedText type="small">
                    {loadingSamples ? 'Loading…' : 'Load sample expenses'}
                  </ThemedText>
                </Pressable>
              </View>
            ) : (
              <ActivityIndicator style={styles.empty} />
            )
          }
        />
      </SafeAreaView>

      <Pressable
        onPress={() => router.push('/add')}
        accessibilityRole="button"
        accessibilityLabel="Add expense"
        style={({ pressed }) => [
          styles.fab,
          { backgroundColor: colors.tint },
          pressed && styles.pressed,
        ]}>
        <ThemedText style={[styles.fabText, { color: colors.onTint }]}>+</ThemedText>
      </Pressable>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  safeArea: { flex: 1 },
  list: {
    padding: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.six * 2,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  header: { paddingTop: Spacing.three + TopTabInset, paddingBottom: Spacing.three, gap: Spacing.one },
  empty: { alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.six },
  emptyEmoji: { fontSize: 40, lineHeight: 48 },
  center: { textAlign: 'center' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerText: { gap: Spacing.one },
  accountButton: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.four,
  },
  errorBanner: { marginTop: Spacing.two, padding: Spacing.three, borderRadius: Spacing.two },
  sampleButton: {
    marginTop: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two + Spacing.one,
    borderRadius: Spacing.four,
  },
  fab: {
    position: 'absolute',
    right: Spacing.four,
    bottom: BottomTabInset + Spacing.four,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
  },
  fabText: { fontSize: 30, lineHeight: 34, fontWeight: 600 },
  pressed: { opacity: 0.8 },
});
