# SpendSnap

A cross-platform expense tracker built with **React Native, Expo, TypeScript and Supabase**. Log what you spend, snap a photo of the receipt, and see where your money goes. Sign in to sync your expenses across devices. One codebase runs on Android, iOS and the web.

![SpendSnap screens: expense list, new expense form, expense detail with receipt, insights](docs/screenshots/showcase.jpg)

## Screens

| Expenses | New expense | Detail with receipt | Insights |
| --- | --- | --- | --- |
| <img src="docs/screenshots/expenses.jpg" width="200" alt="Expense list with monthly total" /> | <img src="docs/screenshots/add.jpg" width="200" alt="New expense form" /> | <img src="docs/screenshots/detail.jpg" width="200" alt="Expense detail showing a receipt photo" /> | <img src="docs/screenshots/insights.jpg" width="200" alt="Monthly chart and category breakdown" /> |

## Features

- **Track expenses**: title, amount, category, date and an optional note, with input validation
- **Receipt photos**: take a photo with the camera or pick one from the library; the file is copied into the app's own storage so it survives even if the original is deleted
- **Monthly total** on the home screen
- **Insights**: a bar chart of the last 6 months and this month's spending by category, with percentages
- **Expense detail** with receipt preview and a delete confirmation
- **Accounts and cloud sync** with Supabase: email sign-up and sign-in, expenses saved to Postgres and shown on every device you sign in on
- **Secure by default**: Row Level Security means each user can only read and change their own expenses
- **Offline first**: works without an account, and signed-in users keep an offline copy; pull to refresh
- **Move to account**: expenses added before signing in can be moved to the account in one tap
- **Sample data**: one tap on the empty screen loads realistic demo expenses, two of them with receipts
- Light and dark mode, native tabs on iOS and Android

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Expo SDK 58, React Native 0.88, React 19 (React Compiler on) |
| Language | TypeScript (strict) |
| Navigation | Expo Router: native tabs, stack, modal, typed routes |
| Device APIs | expo-image-picker (camera and library), expo-file-system, expo-image |
| Backend | Supabase: Auth (email/password), Postgres with Row Level Security |
| Storage | AsyncStorage for the session and the offline cache, behind React context stores |
| Charts | Plain React Native views, no chart library |

## Run it

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone <this-repo-url>
cd spendsnap
npm install
npx expo start
```

### Cloud sync (optional)

The app runs fully offline without any setup. To turn on accounts and sync:

1. Create a free project at [supabase.com](https://supabase.com).
2. In the dashboard, open **SQL Editor**, paste [`supabase/migrations/0001_expenses.sql`](supabase/migrations/0001_expenses.sql) and run it. It creates the `expenses` table and its Row Level Security policies.
3. Copy `.env.example` to `.env` and fill in the **Project URL** and the **publishable key** (Project Settings → API Keys). Both are safe to ship in an app; never use the secret key here.
4. Restart `npx expo start`.

New Supabase projects ask users to confirm their email before the first sign-in. For quick testing you can turn this off under **Authentication → Sign In / Providers → Email → Confirm email**.

### On your phone with Expo Go (easiest)

1. Install **Expo Go** from the Google Play Store or the App Store.
2. Make sure your phone and computer are on the **same Wi-Fi network**.
3. Run `npx expo start` and scan the QR code shown in the terminal:
   - **Android**: open Expo Go and tap *Scan QR code*.
   - **iPhone**: use the normal Camera app and tap the banner.
4. On the empty screen, tap **Load sample expenses** to see the app with demo data.

If your phone can't reach your computer (office or public Wi-Fi), start with a tunnel instead: `npx expo start --tunnel`.

### In the browser

Run `npx expo start --web`, or press `w` in the terminal after `npx expo start`. The camera button is hidden on the web; you can still pick a photo from your computer.

### Android emulator

With Android Studio and an emulator installed, press `a` in the terminal after `npx expo start`.

## Building installable apps

Builds run in the cloud with [EAS Build](https://docs.expo.dev/build/introduction/), so an iOS build does not need a Mac:

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android   # APK / AAB
npx eas-cli@latest build --platform ios       # needs an Apple Developer account
```

## Project structure

```
src/
  app/                    routes (Expo Router)
    _layout.tsx           root stack + data provider
    (tabs)/_layout.tsx    native tab bar
    (tabs)/index.tsx      expense list + monthly total
    (tabs)/insights.tsx   charts
    add.tsx               new expense form (modal)
    account.tsx           sign in, sign up, sync status (modal)
    expense/[id].tsx      expense detail
  lib/
    supabase.ts           Supabase client (session in AsyncStorage)
    auth.tsx              auth state: sign in, sign up, sign out
    expense-cloud.ts      reads and writes the expenses table
    expense-store.tsx     expenses state: local or cloud, offline cache, optimistic updates
    receipt.ts            copies receipt photos into app storage (native)
    receipt.web.ts        web version (inline image data)
    categories.ts, format.ts, types.ts, sample-data.ts
  components/             shared UI (expense row, themed text/views)
supabase/migrations/      database schema and Row Level Security policies
assets/sample/            demo receipt images
docs/screenshots/         images used in this README
```

## Checks

```bash
npx tsc --noEmit   # type check
npx expo lint      # lint
```

## License

MIT, see [LICENSE](LICENSE).
