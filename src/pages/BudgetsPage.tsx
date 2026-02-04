import {
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonPage,
  IonProgressBar,
  IonTitle,
  IonToolbar,
  IonInput,
  IonToast
} from '@ionic/react';
import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';

import MonthPicker from '../components/MonthPicker';
import { db } from '../data/db';
import { useAppCurrency } from '../hooks/useAppCurrency';
import type { Budget, Category, MonthKey } from '../types';
import { monthKeyToRange, toMonthKey } from '../utils/dates';
import { formatMinor, minorToDecimalString, parseAmountToMinor } from '../utils/money';

export default function BudgetsPage() {
  const currency = useAppCurrency();
  const [month, setMonth] = useState<MonthKey>(toMonthKey(Date.now()));
  const [toast, setToast] = useState<string | undefined>(undefined);

  const categories = useLiveQuery(() => db.categories.toArray(), []);
  const budgets = useLiveQuery(() => db.budgets.where('month').equals(month).toArray(), [month]);
  const txs = useLiveQuery(async () => {
    const { start, endExclusive } = monthKeyToRange(month);
    const rows = await db.transactions.where('occurredAt').between(start, endExclusive, true, false).toArray();
    return rows.filter((t) => !t.deletedAt && t.type === 'expense');
  }, [month]);

  const expenseCategories = useMemo(
    () => (categories ?? []).filter((c) => !c.archivedAt && (c.type === 'expense' || c.type === 'both')),
    [categories]
  );

  const budgetsByCategoryId = useMemo<Record<string, Budget | undefined>>(() => {
    const out: Record<string, Budget | undefined> = {};
    for (const b of budgets ?? []) out[b.categoryId] = b;
    return out;
  }, [budgets]);

  const spentByCategoryId = useMemo(() => {
    const out = new Map<string, number>();
    for (const t of txs ?? []) {
      if (t.currency !== currency) continue;
      if (!t.categoryId) continue;
      out.set(t.categoryId, (out.get(t.categoryId) ?? 0) + t.amountMinor);
    }
    return out;
  }, [txs, currency]);

  async function saveBudget(categoryId: string, amountText: string) {
    const trimmed = amountText.trim();
    const existing = budgetsByCategoryId[categoryId];
    if (!trimmed) {
      if (existing) {
        await db.budgets.delete(existing.id);
        setToast('Budget cleared.');
      }
      return;
    }
    const amountMinor = parseAmountToMinor(trimmed, currency);
    if (amountMinor === null || amountMinor <= 0) {
      setToast('Enter a valid budget amount.');
      return;
    }
    const now = Date.now();
    const id = `${month}:${categoryId}`;
    await db.budgets.put({
      id,
      month,
      categoryId,
      currency,
      amountMinor,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    });
    setToast('Budget saved.');
  }

  return (
    <IonPage>
      <IonHeader translucent>
        <IonToolbar>
          <IonTitle>Budgets</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <div className="app-page">
          <IonList inset>
            <MonthPicker value={month} onChange={setMonth} />
          </IonList>

          <IonList inset>
            <IonItem>
              <IonLabel>
                <strong>Monthly budgets</strong>
              </IonLabel>
            </IonItem>

            {expenseCategories.map((c: Category) => {
              const budget = budgetsByCategoryId[c.id];
              const spent = spentByCategoryId.get(c.id) ?? 0;
              const progress = budget?.amountMinor ? Math.min(1, spent / budget.amountMinor) : 0;
              return (
                <IonItem key={c.id}>
                  <IonLabel>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                      <span>
                        {c.icon} {c.name}
                      </span>
                      <span style={{ whiteSpace: 'nowrap' }}>
                        {formatMinor(spent, currency)}
                        {budget ? ` / ${formatMinor(budget.amountMinor, currency)}` : ''}
                      </span>
                    </div>
                    <IonProgressBar value={progress} />
                    <IonNote color="medium">{budget ? '' : 'No budget set'}</IonNote>
                  </IonLabel>
                  <IonInput
                    style={{ maxWidth: 160 }}
                    inputMode="decimal"
                    placeholder="Budget"
                    value={budget ? minorToDecimalString(budget.amountMinor, currency) : ''}
                    debounce={500}
                    onIonChange={(e) => saveBudget(c.id, String(e.detail.value ?? ''))}
                  />
                </IonItem>
              );
            })}

            {expenseCategories.length === 0 ? (
              <IonItem>
                <IonLabel className="muted">No expense categories yet. Add one in Settings.</IonLabel>
              </IonItem>
            ) : null}
          </IonList>
        </div>

        <IonToast isOpen={!!toast} message={toast} duration={1800} onDidDismiss={() => setToast(undefined)} />
      </IonContent>
    </IonPage>
  );
}
