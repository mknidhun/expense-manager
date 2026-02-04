export type ID = string;
export type TimestampMs = number;

export type CurrencyCode = string;

export type TransactionType = 'expense' | 'income' | 'transfer';

export type CategoryType = 'expense' | 'income' | 'both';
export type AccountType = 'cash' | 'bank' | 'card' | 'wallet';

export type RecurringCadence = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface Category {
  id: ID;
  name: string;
  color: string;
  icon: string;
  type: CategoryType;
  createdAt: TimestampMs;
  updatedAt: TimestampMs;
  archivedAt?: TimestampMs;
}

export interface Account {
  id: ID;
  name: string;
  type: AccountType;
  currency: CurrencyCode;
  createdAt: TimestampMs;
  updatedAt: TimestampMs;
  archivedAt?: TimestampMs;
}

export interface Attachment {
  id: ID;
  kind: 'receipt';
  mimeType: string;
  fileName?: string;
  size?: number;
  dataUrl: string;
  createdAt: TimestampMs;
}

export interface Transaction {
  id: ID;
  type: TransactionType;
  accountId: ID;
  toAccountId?: ID;
  categoryId?: ID;
  currency: CurrencyCode;
  amountMinor: number;
  occurredAt: TimestampMs;
  notes?: string;
  tags?: string[];
  attachmentId?: ID;
  createdAt: TimestampMs;
  updatedAt: TimestampMs;
  deletedAt?: TimestampMs;
}

export type MonthKey = `${number}-${'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10' | '11' | '12'}`;

export interface Budget {
  id: ID;
  month: MonthKey;
  categoryId: ID;
  currency: CurrencyCode;
  amountMinor: number;
  createdAt: TimestampMs;
  updatedAt: TimestampMs;
}

export interface RecurringRuleTemplate {
  type: TransactionType;
  accountId: ID;
  toAccountId?: ID;
  categoryId?: ID;
  currency: CurrencyCode;
  amountMinor: number;
  notes?: string;
  tags?: string[];
  attachmentId?: ID;
}

export interface RecurringRule {
  id: ID;
  active: boolean;
  cadence: RecurringCadence;
  interval: number;
  nextRunAt: TimestampMs;
  lastRunAt?: TimestampMs;
  template: RecurringRuleTemplate;
  createdAt: TimestampMs;
  updatedAt: TimestampMs;
  deletedAt?: TimestampMs;
}

export interface Kv {
  key: string;
  value: unknown;
  updatedAt: TimestampMs;
}

export interface ExportV1 {
  schema: 1;
  exportedAt: TimestampMs;
  app: 'expense-manager';
  data: {
    categories: Category[];
    accounts: Account[];
    transactions: Transaction[];
    budgets: Budget[];
    recurringRules: RecurringRule[];
    attachments: Attachment[];
    kv: Kv[];
  };
}

