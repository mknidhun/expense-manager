import Dexie, { type Table } from 'dexie';

import type { Account, Attachment, Budget, Category, Kv, RecurringRule, Transaction } from '../types';

export class AppDB extends Dexie {
  categories!: Table<Category, string>;
  accounts!: Table<Account, string>;
  transactions!: Table<Transaction, string>;
  budgets!: Table<Budget, string>;
  recurringRules!: Table<RecurringRule, string>;
  attachments!: Table<Attachment, string>;
  kv!: Table<Kv, string>;

  constructor() {
    super('expense_manager');
    this.version(1).stores({
      categories: 'id, name, type, archivedAt, updatedAt',
      accounts: 'id, name, archivedAt, updatedAt',
      transactions: 'id, type, occurredAt, accountId, categoryId, updatedAt, deletedAt',
      budgets: 'id, month, categoryId, updatedAt',
      recurringRules: 'id, active, nextRunAt, updatedAt, deletedAt',
      attachments: 'id, createdAt',
      kv: 'key, updatedAt'
    });
  }
}

export const db = new AppDB();

