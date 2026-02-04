import { db } from './db';
import type { RecurringRule, Transaction } from '../types';
import { addCadence } from '../utils/dates';
import { newId } from '../utils/id';

function toTransactionFromRule(rule: RecurringRule, occurredAt: number, now: number): Transaction {
  return {
    id: newId(),
    type: rule.template.type,
    accountId: rule.template.accountId,
    toAccountId: rule.template.toAccountId,
    categoryId: rule.template.categoryId,
    currency: rule.template.currency,
    amountMinor: rule.template.amountMinor,
    occurredAt,
    notes: rule.template.notes,
    tags: rule.template.tags,
    attachmentId: rule.template.attachmentId,
    createdAt: now,
    updatedAt: now
  };
}

export async function runRecurringRules(options?: { now?: number; maxInstancesPerRule?: number }): Promise<number> {
  const now = options?.now ?? Date.now();
  const maxInstancesPerRule = options?.maxInstancesPerRule ?? 24;
  const rules = await db.recurringRules.where('active').equals(true).and((r) => !r.deletedAt).toArray();

  let created = 0;
  for (const rule of rules) {
    if (rule.nextRunAt > now) continue;
    let nextRunAt = rule.nextRunAt;
    let instances = 0;
    const txns: Transaction[] = [];

    while (nextRunAt <= now && instances < maxInstancesPerRule) {
      txns.push(toTransactionFromRule(rule, nextRunAt, now));
      nextRunAt = addCadence(nextRunAt, rule.cadence, rule.interval);
      instances++;
    }

    if (txns.length === 0) continue;
    await db.transaction('rw', db.transactions, db.recurringRules, async () => {
      await db.transactions.bulkAdd(txns);
      await db.recurringRules.update(rule.id, { lastRunAt: now, nextRunAt, updatedAt: now });
    });
    created += txns.length;
  }

  return created;
}

