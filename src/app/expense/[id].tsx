import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getCategory } from '@/lib/categories';
import { useExpenses } from '@/lib/expense-store';
import { formatDate, formatMoney } from '@/lib/format';

function confirmDelete(onConfirm: () => void) {
  if (Platform.OS === 'web') {
    // Alert.alert buttons are not supported on web.
    if (window.confirm('Delete this expense? This cannot be undone.')) onConfirm();
    return;
  }
  Alert.alert('Delete expense?', 'This cannot be undone.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onConfirm },
  ]);
}

export default function ExpenseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getExpense, removeExpense, loaded } = useExpenses();
  const colors = useTheme();
  const expense = getExpense(id);

  if (!expense) {
    return (
      <ThemedView style={[styles.screen, styles.centered]}>
        <ThemedText themeColor="textSecondary">
          {loaded ? 'This expense no longer exists.' : 'Loading…'}
        </ThemedText>
      </ThemedView>
    );
  }

  const category = getCategory(expense.category);

  return (
    <ThemedView style={styles.screen}>
      <Stack.Screen options={{ title: expense.title }} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <ThemedText type="subtitle">{formatMoney(expense.amount)}</ThemedText>
          <ThemedText themeColor="textSecondary">
            {category.emoji} {category.label} · {formatDate(expense.date)}
          </ThemedText>
        </View>

        {expense.note && (
          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText type="smallBold">Note</ThemedText>
            <ThemedText>{expense.note}</ThemedText>
          </ThemedView>
        )}

        <ThemedView type="backgroundElement" style={styles.card}>
          <ThemedText type="smallBold">Receipt</ThemedText>
          {expense.receiptUri ? (
            <Image
              source={{ uri: expense.receiptUri }}
              style={styles.receipt}
              contentFit="contain"
              accessibilityLabel="Receipt photo"
            />
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              No receipt attached.
            </ThemedText>
          )}
        </ThemedView>

        <Pressable
          accessibilityRole="button"
          onPress={() =>
            confirmDelete(() => {
              removeExpense(expense.id);
              router.back();
            })
          }
          style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
          <ThemedText type="smallBold" style={{ color: colors.danger }}>
            Delete expense
          </ThemedText>
        </Pressable>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  centered: { alignItems: 'center', justifyContent: 'center' },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  hero: { alignItems: 'center', gap: Spacing.one, paddingVertical: Spacing.four },
  card: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two },
  receipt: { width: '100%', aspectRatio: 3 / 4, borderRadius: Spacing.two },
  deleteButton: { alignItems: 'center', paddingVertical: Spacing.three },
  pressed: { opacity: 0.6 },
});
