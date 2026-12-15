import { Asset } from 'expo-asset';

import { toISODate } from './format';
import type { NewExpense } from './types';

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toISODate(d);
}

async function assetUri(module: number): Promise<string> {
  const [asset] = await Asset.loadAsync(module);
  return asset.localUri ?? asset.uri;
}

/** Realistic demo expenses spread over the last few months, two with receipts. */
export async function buildSampleExpenses(): Promise<NewExpense[]> {
  const [lunchReceipt, pharmacyReceipt] = await Promise.all([
    assetUri(require('@/assets/sample/receipt-lunch.jpg')),
    assetUri(require('@/assets/sample/receipt-pharmacy.jpg')),
  ]);

  return [
    {
      title: 'Lunch with client',
      amount: 34.1,
      category: 'food',
      date: daysAgo(1),
      note: 'Project kickoff, Green Bowl Cafe',
      receiptUri: lunchReceipt,
    },
    { title: 'Uber to airport', amount: 27.4, category: 'transport', date: daysAgo(2) },
    { title: 'Internet bill', amount: 59.99, category: 'bills', date: daysAgo(4) },
    {
      title: 'Pharmacy',
      amount: 27.9,
      category: 'health',
      date: daysAgo(6),
      receiptUri: pharmacyReceipt,
    },
    { title: 'Movie night', amount: 24, category: 'entertainment', date: daysAgo(9) },
    { title: 'Groceries', amount: 86.35, category: 'food', date: daysAgo(36) },
    { title: 'Running shoes', amount: 119, category: 'shopping', date: daysAgo(48) },
    { title: 'Electricity bill', amount: 72.15, category: 'bills', date: daysAgo(70) },
    { title: 'Train tickets', amount: 45.6, category: 'transport', date: daysAgo(98) },
    { title: 'Dinner out', amount: 63.8, category: 'food', date: daysAgo(130) },
  ];
}
