import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import {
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
import { CATEGORIES } from '@/lib/categories';
import { useExpenses } from '@/lib/expense-store';
import { isValidISODate, parseAmount, todayISO } from '@/lib/format';
import { saveReceipt } from '@/lib/receipt';
import type { CategoryId } from '@/lib/types';

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.6,
  // expo-file-system is not available on web, so the photo is stored inline there.
  base64: Platform.OS === 'web',
};

export default function AddExpenseScreen() {
  const { addExpense } = useExpenses();
  const colors = useTheme();

  const [title, setTitle] = useState('');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState<CategoryId>('food');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function pickPhoto(source: 'camera' | 'library') {
    setError(null);
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError(`Permission to use the ${source === 'camera' ? 'camera' : 'photo library'} was denied.`);
      return;
    }
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(PICKER_OPTIONS)
        : await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
    if (!result.canceled) setPhoto(result.assets[0]);
  }

  async function save() {
    const amount = parseAmount(amountText);
    if (!title.trim()) return setError('Please enter what you paid for.');
    if (amount === null) return setError('Please enter a valid amount, e.g. 12.50');
    if (!isValidISODate(date)) return setError('Please enter the date as YYYY-MM-DD.');

    setSaving(true);
    setError(null);
    try {
      const receiptUri = photo ? await saveReceipt(photo) : undefined;
      addExpense({
        title: title.trim(),
        amount,
        category,
        date,
        note: note.trim() || undefined,
        receiptUri,
      });
      router.back();
    } catch (e) {
      console.warn('Could not save expense', e);
      setError('Could not save the receipt photo. Please try again.');
      setSaving(false);
    }
  }

  const inputStyle = [
    styles.input,
    { color: colors.text, backgroundColor: colors.backgroundElement },
  ];

  return (
    <ThemedView style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Field label="What did you pay for?">
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Coffee with client"
              placeholderTextColor={colors.textSecondary}
              style={inputStyle}
              autoFocus
            />
          </Field>

          <Field label="Amount (USD)">
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              placeholder="0.00"
              placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad"
              style={inputStyle}
            />
          </Field>

          <Field label="Category">
            <View style={styles.chips}>
              {CATEGORIES.map((c) => {
                const selected = c.id === category;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => setCategory(c.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[
                      styles.chip,
                      { backgroundColor: selected ? c.color : colors.backgroundElement },
                    ]}>
                    <ThemedText
                      type="small"
                      style={selected ? { color: '#fff' } : undefined}>
                      {c.emoji} {c.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </Field>

          <Field label="Date">
            <TextInput
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.textSecondary}
              style={inputStyle}
              autoCapitalize="none"
            />
          </Field>

          <Field label="Note (optional)">
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Anything to remember"
              placeholderTextColor={colors.textSecondary}
              style={[inputStyle, styles.multiline]}
              multiline
            />
          </Field>

          <Field label="Receipt (optional)">
            {photo ? (
              <View style={styles.photoBox}>
                <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" />
                <Pressable onPress={() => setPhoto(null)} accessibilityRole="button">
                  <ThemedText type="small" style={{ color: colors.danger }}>
                    Remove photo
                  </ThemedText>
                </Pressable>
              </View>
            ) : (
              <View style={styles.photoButtons}>
                {Platform.OS !== 'web' && (
                  <SecondaryButton label="📷 Take photo" onPress={() => pickPhoto('camera')} />
                )}
                <SecondaryButton label="🖼️ Choose photo" onPress={() => pickPhoto('library')} />
              </View>
            )}
          </Field>

          {error && (
            <ThemedText type="small" style={{ color: colors.danger }} accessibilityRole="alert">
              {error}
            </ThemedText>
          )}

          <Pressable
            onPress={save}
            disabled={saving}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.saveButton,
              { backgroundColor: colors.tint },
              (pressed || saving) && styles.pressed,
            ]}>
            <ThemedText type="smallBold" style={{ color: colors.onTint }}>
              {saving ? 'Saving…' : 'Save expense'}
            </ThemedText>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <ThemedText type="smallBold">{label}</ThemedText>
      {children}
    </View>
  );
}

function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.secondaryButton,
        { backgroundColor: colors.backgroundElement },
        pressed && styles.pressed,
      ]}>
      <ThemedText type="small">{label}</ThemedText>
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
  field: { gap: Spacing.two },
  input: {
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.one,
    fontSize: 16,
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.four,
  },
  photoButtons: { flexDirection: 'row', gap: Spacing.two },
  secondaryButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.two,
  },
  photoBox: { gap: Spacing.two, alignItems: 'flex-start' },
  photo: { width: '100%', aspectRatio: 3 / 4, maxHeight: 320, borderRadius: Spacing.two },
  saveButton: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  pressed: { opacity: 0.7 },
});
