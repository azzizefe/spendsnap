export type CategoryId =
  | 'food'
  | 'transport'
  | 'shopping'
  | 'bills'
  | 'health'
  | 'entertainment'
  | 'other';

export type Expense = {
  id: string;
  title: string;
  /** Amount in the currency's major unit, e.g. 12.5 = $12.50 */
  amount: number;
  category: CategoryId;
  /** Calendar date of the expense, YYYY-MM-DD */
  date: string;
  note?: string;
  /** Local file URI (native) or data URI (web) of the receipt photo */
  receiptUri?: string;
  createdAt: number;
};

export type NewExpense = Omit<Expense, 'id' | 'createdAt'>;
