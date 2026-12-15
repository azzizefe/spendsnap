import { supabase } from './supabase';
import type { CategoryId, Expense } from './types';

/** A row of the `public.expenses` table (see supabase/migrations). */
type ExpenseRow = {
  id: string;
  title: string;
  amount: number | string;
  category: string;
  date: string;
  note: string | null;
  receipt_uri: string | null;
  created_at: number | string;
};

const COLUMNS = 'id, title, amount, category, date, note, receipt_uri, created_at';

function fromRow(row: ExpenseRow): Expense {
  return {
    id: row.id,
    title: row.title,
    // Postgres numeric and bigint can arrive as strings.
    amount: Number(row.amount),
    category: row.category as CategoryId,
    date: row.date,
    note: row.note ?? undefined,
    receiptUri: row.receipt_uri ?? undefined,
    createdAt: Number(row.created_at),
  };
}

function toRow(expense: Expense) {
  return {
    id: expense.id,
    title: expense.title,
    amount: expense.amount,
    category: expense.category,
    date: expense.date,
    note: expense.note ?? null,
    receipt_uri: expense.receiptUri ?? null,
    created_at: expense.createdAt,
    // user_id is filled in by the database from the signed-in user.
  };
}

function client() {
  if (!supabase) throw new Error('Supabase is not configured');
  return supabase;
}

/** All expenses of the signed-in user. Row Level Security limits rows to their own. */
export async function fetchExpenses(): Promise<Expense[]> {
  const { data, error } = await client().from('expenses').select(COLUMNS);
  if (error) throw new Error(error.message);
  return (data as ExpenseRow[]).map(fromRow);
}

export async function insertExpenses(expenses: Expense[]): Promise<void> {
  if (expenses.length === 0) return;
  const { error } = await client().from('expenses').insert(expenses.map(toRow));
  if (error) throw new Error(error.message);
}

export async function deleteExpense(id: string): Promise<void> {
  const { error } = await client().from('expenses').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
