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

import { deleteReceipt } from './receipt';
import type { Expense, NewExpense } from './types';

const STORAGE_KEY = 'spendsnap/expenses/v1';

type ExpenseStore = {
  expenses: Expense[];
  loaded: boolean;
  addExpense: (input: NewExpense) => Expense;
  addMany: (inputs: NewExpense[]) => void;
  removeExpense: (id: string) => void;
  getExpense: (id: string) => Expense | undefined;
};

const ExpenseContext = createContext<ExpenseStore | null>(null);

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Newest expense date first; same day falls back to creation time. */
function sortExpenses(list: Expense[]): Expense[] {
  return [...list].sort((a, b) =>
    a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1,
  );
}

export function ExpenseProvider({ children }: { children: ReactNode }) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loaded, setLoaded] = useState(false);
  // Skip the first save so the empty initial state never overwrites stored data.
  const hydrated = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setExpenses(sortExpenses(JSON.parse(raw) as Expense[]));
      })
      .catch((error) => console.warn('Could not load expenses', error))
      .finally(() => {
        hydrated.current = true;
        setLoaded(true);
      });
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(expenses)).catch((error) =>
      console.warn('Could not save expenses', error),
    );
  }, [expenses]);

  const addExpense = useCallback((input: NewExpense) => {
    const expense: Expense = { ...input, id: newId(), createdAt: Date.now() };
    setExpenses((current) => sortExpenses([expense, ...current]));
    return expense;
  }, []);

  const addMany = useCallback((inputs: NewExpense[]) => {
    const now = Date.now();
    const created = inputs.map((input, i) => ({ ...input, id: newId(), createdAt: now - i }));
    setExpenses((current) => sortExpenses([...created, ...current]));
  }, []);

  const removeExpense = useCallback(
    (id: string) => {
      deleteReceipt(expenses.find((e) => e.id === id)?.receiptUri);
      setExpenses((current) => current.filter((e) => e.id !== id));
    },
    [expenses],
  );

  const getExpense = useCallback(
    (id: string) => expenses.find((e) => e.id === id),
    [expenses],
  );

  const value = useMemo(
    () => ({ expenses, loaded, addExpense, addMany, removeExpense, getExpense }),
    [expenses, loaded, addExpense, addMany, removeExpense, getExpense],
  );

  return <ExpenseContext.Provider value={value}>{children}</ExpenseContext.Provider>;
}

export function useExpenses(): ExpenseStore {
  const store = useContext(ExpenseContext);
  if (!store) throw new Error('useExpenses must be used inside <ExpenseProvider>');
  return store;
}
