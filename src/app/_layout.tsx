import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider } from '@/lib/auth';
import { ExpenseProvider } from '@/lib/expense-store';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <ExpenseProvider>
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Expenses' }} />
            <Stack.Screen name="add" options={{ title: 'New expense', presentation: 'modal' }} />
            <Stack.Screen name="expense/[id]" options={{ title: 'Expense' }} />
            <Stack.Screen name="account" options={{ title: 'Account', presentation: 'modal' }} />
          </Stack>
        </ExpenseProvider>
      </AuthProvider>
      <AnimatedSplashOverlay />
    </ThemeProvider>
  );
}
