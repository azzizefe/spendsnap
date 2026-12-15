import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getCategory } from '@/lib/categories';
import { formatDate, formatMoney } from '@/lib/format';
import type { Expense } from '@/lib/types';

export function ExpenseRow({ expense }: { expense: Expense }) {
  const category = getCategory(expense.category);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/expense/[id]', params: { id: expense.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${expense.title}, ${formatMoney(expense.amount)}`}
      style={({ pressed }) => pressed && styles.pressed}>
      <ThemedView type="backgroundElement" style={styles.row}>
        <View style={[styles.badge, { backgroundColor: category.color + '33' }]}>
          <ThemedText>{category.emoji}</ThemedText>
        </View>
        <View style={styles.middle}>
          <ThemedText numberOfLines={1}>{expense.title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {category.label} · {formatDate(expense.date)}
            {expense.receiptUri ? ' · 📎' : ''}
          </ThemedText>
        </View>
        <ThemedText type="smallBold">{formatMoney(expense.amount)}</ThemedText>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  badge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  middle: { flex: 1, gap: Spacing.half },
});
