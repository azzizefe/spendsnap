import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { useAuth } from './auth';
import { deleteExpense, fetchExpenses, insertExpenses } from './expense-cloud';
import { deleteReceipt } from './receipt';
import type { Expense, NewExpense } from './types';

/** Expenses kept on this device while signed out. */
const LOCAL_KEY = 'spendsnap/expenses/v1';
/** Offline copy of a signed-in user's cloud expenses, so the list shows instantly. */
const cacheKey = (userId: string) => `spendsnap/expenses/cloud/${userId}`;

type ExpenseStore = {
  expenses: Expense[];
  loaded: boolean;
  /** True when expenses are saved to the signed-in user's account. */
  cloud: boolean;
  syncing: boolean;
  syncError: string | null;
  clearSyncError: () => void;
  refresh: () => Promise<void>;
  addExpense: (input: NewExpense) => Expense;
  addMany: (inputs: NewExpense[]) => void;
  removeExpense: (id: string) => void;
  getExpense: (id: string) => Expense | undefined;
  /** Expenses saved on this device before signing in. */
  countDeviceExpenses: () => Promise<number>;
  /** Uploads this device's expenses to the account, then removes the device copy. */
  moveDeviceExpensesToAccount: () => Promise<number>;
};

const ExpenseContext = createContext<ExpenseStore | null>(null);

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Newest expense date first; same day falls back to creation time. */
function sortExpenses(list: Expense[]): Expense[] {
  return [...list].sort((a, b) =>
    a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1,
  );
}

async function readList(key: string): Promise<Expense[]> {
  const raw = await AsyncStorage.getItem(key);
  return raw ? (JSON.parse(raw) as Expense[]) : [];
}

export function ExpenseProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;
  const storageKey = userId ? cacheKey(userId) : LOCAL_KEY;

  const [expenses, setExpenses] = useState<Expense[]>([]);
  // The storage key whose data is on screen; anything else means still loading.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const loaded = !authLoading && loadedFor === storageKey;
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  // The storage key the current list was loaded from. Saving waits for it, so an
  // empty list never overwrites stored data, and one account never writes into another's.
  const loadedKey = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setSyncing(true);
    try {
      setExpenses(sortExpenses(await fetchExpenses()));
      setSyncError(null);
    } catch (error) {
      setSyncError(`Could not load from the cloud: ${(error as Error).message}`);
    } finally {
      setSyncing(false);
    }
  }, [userId]);

  // Load whenever the signed-in user changes: the device copy first, then the cloud.
  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    loadedKey.current = null;
    readList(storageKey)
      .then((list) => {
        if (!cancelled) setExpenses(sortExpenses(list));
      })
      .catch((error) => console.warn('Could not load expenses', error))
      .finally(() => {
        if (cancelled) return;
        loadedKey.current = storageKey;
        setLoadedFor(storageKey);
        refresh();
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, storageKey, refresh]);

  useEffect(() => {
    if (loadedKey.current !== storageKey) return;
    AsyncStorage.setItem(storageKey, JSON.stringify(expenses)).catch((error) =>
      console.warn('Could not save expenses', error),
    );
  }, [expenses, storageKey]);

  /** Shows new expenses at once and, when signed in, uploads them; undone if that fails. */
  const addAll = useCallback(
    (created: Expense[]) => {
      setExpenses((current) => sortExpenses([...created, ...current]));
      if (!userId) return;
      insertExpenses(created).catch((error: Error) => {
        const ids = new Set(created.map((e) => e.id));
        setExpenses((current) => current.filter((e) => !ids.has(e.id)));
        setSyncError(`Could not save to the cloud: ${error.message}`);
      });
    },
    [userId],
  );

  const addExpense = useCallback(
    (input: NewExpense) => {
      const expense: Expense = { ...input, id: newId(), createdAt: Date.now() };
      addAll([expense]);
      return expense;
    },
    [addAll],
  );

  const addMany = useCallback(
    (inputs: NewExpense[]) => {
      const now = Date.now();
      addAll(inputs.map((input, i) => ({ ...input, id: newId(), createdAt: now - i })));
    },
    [addAll],
  );

  const removeExpense = useCallback(
    (id: string) => {
      const removed = expenses.find((e) => e.id === id);
      if (!removed) return;
      setExpenses((current) => current.filter((e) => e.id !== id));
      if (!userId) {
        deleteReceipt(removed.receiptUri);
        return;
      }
      deleteExpense(id)
        .then(() => deleteReceipt(removed.receiptUri))
        .catch((error: Error) => {
          setExpenses((current) => sortExpenses([removed, ...current]));
          setSyncError(`Could not delete from the cloud: ${error.message}`);
        });
    },
    [expenses, userId],
  );

  const getExpense = useCallback(
    (id: string) => expenses.find((e) => e.id === id),
    [expenses],
  );

  const countDeviceExpenses = useCallback(
    async () => (userId ? (await readList(LOCAL_KEY)).length : 0),
    [userId],
  );

  const moveDeviceExpensesToAccount = useCallback(async () => {
    if (!userId) return 0;
    const local = await readList(LOCAL_KEY);
    if (local.length === 0) return 0;
    await insertExpenses(local);
    await AsyncStorage.removeItem(LOCAL_KEY);
    setExpenses((current) => sortExpenses([...local, ...current]));
    return local.length;
  }, [userId]);

  const value = useMemo(
    () => ({
      expenses,
      loaded,
      cloud: userId !== null,
      syncing,
      syncError,
      clearSyncError: () => setSyncError(null),
      refresh,
      addExpense,
      addMany,
      removeExpense,
      getExpense,
      countDeviceExpenses,
      moveDeviceExpensesToAccount,
    }),
    [
      expenses,
      loaded,
      userId,
      syncing,
      syncError,
      refresh,
      addExpense,
      addMany,
      removeExpense,
      getExpense,
      countDeviceExpenses,
      moveDeviceExpensesToAccount,
    ],
  );

  return <ExpenseContext.Provider value={value}>{children}</ExpenseContext.Provider>;
}

export function useExpenses(): ExpenseStore {
  const store = useContext(ExpenseContext);
  if (!store) throw new Error('useExpenses must be used inside <ExpenseProvider>');
  return store;
}
