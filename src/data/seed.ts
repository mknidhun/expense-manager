import { db } from './db';
import { newId } from '../utils/id';
import type { Account, Category, Kv } from '../types';

function defaultCategories(now: number): Category[] {
  return [
    { id: newId(), name: 'Food', icon: '🍔', color: '#f59e0b', type: 'expense', createdAt: now, updatedAt: now },
    { id: newId(), name: 'Transport', icon: '🚌', color: '#38bdf8', type: 'expense', createdAt: now, updatedAt: now },
    { id: newId(), name: 'Housing', icon: '🏠', color: '#a78bfa', type: 'expense', createdAt: now, updatedAt: now },
    { id: newId(), name: 'Utilities', icon: '💡', color: '#f97316', type: 'expense', createdAt: now, updatedAt: now },
    { id: newId(), name: 'Health', icon: '🩺', color: '#22c55e', type: 'expense', createdAt: now, updatedAt: now },
    { id: newId(), name: 'Entertainment', icon: '🎬', color: '#fb7185', type: 'expense', createdAt: now, updatedAt: now },
    { id: newId(), name: 'Shopping', icon: '🛍️', color: '#60a5fa', type: 'expense', createdAt: now, updatedAt: now },
    { id: newId(), name: 'Travel', icon: '✈️', color: '#34d399', type: 'expense', createdAt: now, updatedAt: now },
    { id: newId(), name: 'Salary', icon: '💼', color: '#22c55e', type: 'income', createdAt: now, updatedAt: now },
    { id: newId(), name: 'Freelance', icon: '🧾', color: '#10b981', type: 'income', createdAt: now, updatedAt: now }
  ];
}

function defaultAccount(now: number, currency: string): Account {
  return { id: newId(), name: 'Cash', type: 'cash', currency, createdAt: now, updatedAt: now };
}

export async function getKv<T>(key: string, fallback: T): Promise<T> {
  const row = await db.kv.get(key);
  return (row?.value as T | undefined) ?? fallback;
}

export async function setKv(key: string, value: unknown): Promise<void> {
  const now = Date.now();
  const row: Kv = { key, value, updatedAt: now };
  await db.kv.put(row);
}

export async function ensureSeeded(): Promise<void> {
  const seeded = await getKv<boolean>('seeded', false);
  if (seeded) return;
  const now = Date.now();
  const currency = (await getKv<string>('currency', 'USD')) || 'USD';

  await db.transaction('rw', db.kv, db.categories, db.accounts, async () => {
    const [categoryCount, accountCount] = await Promise.all([db.categories.count(), db.accounts.count()]);
    if (categoryCount === 0) await db.categories.bulkAdd(defaultCategories(now));
    if (accountCount === 0) await db.accounts.add(defaultAccount(now, currency));
    await db.kv.put({ key: 'seeded', value: true, updatedAt: now });
    if (!(await db.kv.get('currency'))) await db.kv.put({ key: 'currency', value: currency, updatedAt: now });
  });
}

