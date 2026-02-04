import { db } from './db';
import type { ExportV1 } from '../types';

export async function exportAll(): Promise<ExportV1> {
  const [categories, accounts, transactions, budgets, recurringRules, attachments, kv] = await Promise.all([
    db.categories.toArray(),
    db.accounts.toArray(),
    db.transactions.toArray(),
    db.budgets.toArray(),
    db.recurringRules.toArray(),
    db.attachments.toArray(),
    db.kv.toArray()
  ]);

  return {
    schema: 1,
    exportedAt: Date.now(),
    app: 'expense-manager',
    data: { categories, accounts, transactions, budgets, recurringRules, attachments, kv }
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function parseExportV1(text: string): ExportV1 {
  const parsed: unknown = JSON.parse(text);
  if (!isObject(parsed)) throw new Error('Invalid backup file');
  if (parsed.app !== 'expense-manager') throw new Error('Not an Expense Manager backup');
  if (parsed.schema !== 1) throw new Error('Unsupported backup schema');
  if (!isObject(parsed.data)) throw new Error('Invalid backup payload');
  return parsed as ExportV1;
}

export async function importAll(payload: ExportV1): Promise<void> {
  await db.transaction(
    'rw',
    db.categories,
    db.accounts,
    db.transactions,
    db.budgets,
    db.recurringRules,
    db.attachments,
    db.kv,
    async () => {
      await Promise.all([
        db.categories.clear(),
        db.accounts.clear(),
        db.transactions.clear(),
        db.budgets.clear(),
        db.recurringRules.clear(),
        db.attachments.clear(),
        db.kv.clear()
      ]);

      await Promise.all([
        db.categories.bulkAdd(payload.data.categories),
        db.accounts.bulkAdd(payload.data.accounts),
        db.transactions.bulkAdd(payload.data.transactions),
        db.budgets.bulkAdd(payload.data.budgets),
        db.recurringRules.bulkAdd(payload.data.recurringRules),
        db.attachments.bulkAdd(payload.data.attachments),
        db.kv.bulkAdd(payload.data.kv)
      ]);
    }
  );
}

