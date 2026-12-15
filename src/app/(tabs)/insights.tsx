import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing, TopTabInset } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CATEGORIES } from '@/lib/categories';
import { useExpenses } from '@/lib/expense-store';
import { formatMoney, formatMonth, monthKey, toISODate } from '@/lib/format';

const MONTHS_SHOWN = 6;
const CHART_HEIGHT = 140;

/** The last N month keys (YYYY-MM), oldest first, ending with the current month. */
function lastMonthKeys(count: number): string[] {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
    return monthKey(toISODate(d));
  });
}

export default function InsightsScreen() {
  const { expenses } = useExpenses();
  const colors = useTheme();

  const { months, currentKey, byCategory, monthTotal } = useMemo(() => {
    const keys = lastMonthKeys(MONTHS_SHOWN);
    const current = keys[keys.length - 1];
    const totals = new Map(keys.map((k) => [k, 0]));
    const categoryTotals = new Map(CATEGORIES.map((c) => [c.id, 0]));
    let total = 0;

    for (const e of expenses) {
      const key = monthKey(e.date);
      if (totals.has(key)) totals.set(key, (totals.get(key) ?? 0) + e.amount);
      if (key === current) {
        categoryTotals.set(e.category, (categoryTotals.get(e.category) ?? 0) + e.amount);
        total += e.amount;
      }
    }

    return {
      months: keys.map((k) => ({ key: k, total: totals.get(k) ?? 0 })),
      currentKey: current,
      monthTotal: total,
      byCategory: CATEGORIES.map((c) => ({ ...c, total: categoryTotals.get(c.id) ?? 0 }))
        .filter((c) => c.total > 0)
        .sort((a, b) => b.total - a.total),
    };
  }, [expenses]);

  const maxMonth = Math.max(...months.map((m) => m.total), 1);

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView style={styles.screen} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Insights</ThemedText>

          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText type="smallBold">Last {MONTHS_SHOWN} months</ThemedText>
            <View style={styles.chart} accessibilityRole="image" accessibilityLabel="Monthly spending chart">
              {months.map((m) => {
                const height = Math.max((m.total / maxMonth) * CHART_HEIGHT, m.total > 0 ? 4 : 0);
                const isCurrent = m.key === currentKey;
                return (
                  <View key={m.key} style={styles.barColumn}>
                    <View style={[styles.barTrack, { height: CHART_HEIGHT }]}>
                      <View
                        style={[
                          styles.bar,
                          {
                            height,
                            backgroundColor: isCurrent ? colors.tint : colors.backgroundSelected,
                          },
                        ]}
                      />
                    </View>
                    <ThemedText type="small" themeColor={isCurrent ? 'text' : 'textSecondary'}>
                      {formatMonth(m.key)}
                    </ThemedText>
                  </View>
                );
              })}
            </View>
          </ThemedView>

          <ThemedView type="backgroundElement" style={styles.card}>
            <View style={styles.rowBetween}>
              <ThemedText type="smallBold">This month by category</ThemedText>
              <ThemedText type="smallBold">{formatMoney(monthTotal)}</ThemedText>
            </View>

            {byCategory.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                No expenses this month yet.
              </ThemedText>
            ) : (
              byCategory.map((c) => {
                const share = c.total / monthTotal;
                return (
                  <View key={c.id} style={styles.categoryRow}>
                    <View style={styles.rowBetween}>
                      <ThemedText type="small">
                        {c.emoji} {c.label}
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {formatMoney(c.total)} · {Math.round(share * 100)}%
                      </ThemedText>
                    </View>
                    <View style={[styles.progressTrack, { backgroundColor: colors.backgroundSelected }]}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${share * 100}%`, backgroundColor: c.color },
                        ]}
                      />
                    </View>
                  </View>
                );
              })
            )}
          </ThemedView>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    padding: Spacing.three,
    paddingTop: Spacing.three + TopTabInset,
    gap: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.six,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  card: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.three },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
  barColumn: { flex: 1, alignItems: 'center', gap: Spacing.one },
  barTrack: { width: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: Spacing.one },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  categoryRow: { gap: Spacing.one },
  progressTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
});
