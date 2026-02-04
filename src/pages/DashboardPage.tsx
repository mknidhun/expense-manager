import {
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonPage,
  IonProgressBar,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';

import Amount from '../components/Amount';
import MonthPicker from '../components/MonthPicker';
import TransactionListItem from '../components/TransactionListItem';
import { db } from '../data/db';
import { useAppCurrency } from '../hooks/useAppCurrency';
import type { Account, Category, MonthKey, Transaction } from '../types';
import { monthKeyToRange, toMonthKey } from '../utils/dates';
import { formatMinor } from '../utils/money';

export default function DashboardPage() {
  const currency = useAppCurrency();
  const [month, setMonth] = useState<MonthKey>(toMonthKey(Date.now()));

  const categories = useLiveQuery(() => db.categories.toArray(), []);
  const accounts = useLiveQuery(() => db.accounts.toArray(), []);
  const budgets = useLiveQuery(() => db.budgets.where('month').equals(month).toArray(), [month]);

  const txs = useLiveQuery(async () => {
    const { start, endExclusive } = monthKeyToRange(month);
    const rows = await db.transactions.where('occurredAt').between(start, endExclusive, true, false).toArray();
    return rows.filter((t) => !t.deletedAt).sort((a, b) => b.occurredAt - a.occurredAt);
  }, [month]);

  const categoriesById = useMemo<Record<string, Category | undefined>>(() => {
    const out: Record<string, Category | undefined> = {};
    for (const c of categories ?? []) out[c.id] = c;
    return out;
  }, [categories]);

  const accountsById = useMemo<Record<string, Account | undefined>>(() => {
    const out: Record<string, Account | undefined> = {};
    for (const a of accounts ?? []) out[a.id] = a;
    return out;
  }, [accounts]);

  const stats = useMemo(() => {
    const relevant = (txs ?? []).filter((t) => t.currency === currency);
    const ignored = (txs ?? []).length - relevant.length;
    let expense = 0;
    let income = 0;
    for (const t of relevant) {
      if (t.type === 'expense') expense += t.amountMinor;
      if (t.type === 'income') income += t.amountMinor;
    }
    const byCategory = new Map<string, number>();
    for (const t of relevant) {
      if (t.type !== 'expense') continue;
      if (!t.categoryId) continue;
      byCategory.set(t.categoryId, (byCategory.get(t.categoryId) ?? 0) + t.amountMinor);
    }
    const topCategories = [...byCategory.entries()]
      .map(([categoryId, amountMinor]) => ({ categoryId, amountMinor }))
      .sort((a, b) => b.amountMinor - a.amountMinor)
      .slice(0, 6);
    return { expense, income, net: income - expense, ignored, topCategories };
  }, [txs, currency]);

  return (
    <IonPage>
      <IonHeader translucent>
        <IonToolbar>
          <IonTitle>Dashboard</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <div className="app-page">
          <IonList inset>
            <MonthPicker value={month} onChange={setMonth} />
          </IonList>

          <div className="ion-padding">
            <IonCard>
              <IonCardHeader>
                <IonCardTitle>Month summary</IonCardTitle>
              </IonCardHeader>
              <IonCardContent>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <IonLabel color="medium">Income</IonLabel>
                    <Amount type="income" amountMinor={stats.income} currency={currency} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <IonLabel color="medium">Expenses</IonLabel>
                    <Amount type="expense" amountMinor={stats.expense} currency={currency} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <IonLabel color="medium">Net</IonLabel>
                    <strong>
                      {stats.net >= 0 ? (
                        <Amount type="income" amountMinor={stats.net} currency={currency} />
                      ) : (
                        <Amount type="expense" amountMinor={Math.abs(stats.net)} currency={currency} />
                      )}
                    </strong>
                  </div>
                  {stats.ignored ? (
                    <IonNote color="medium" style={{ marginTop: 8, display: 'block' }}>
                      Note: {stats.ignored} transaction(s) ignored because they are not in {currency}.
                    </IonNote>
                  ) : null}
                </div>
              </IonCardContent>
            </IonCard>
          </div>

          <IonList inset>
            <IonItem>
              <IonLabel>
                <strong>Top categories</strong>
              </IonLabel>
            </IonItem>
            {stats.topCategories.length ? (
              stats.topCategories.map(({ categoryId, amountMinor }) => {
                const c = categoriesById[categoryId];
                const label = c ? `${c.icon} ${c.name}` : 'Unknown';
                const pct = stats.expense > 0 ? amountMinor / stats.expense : 0;
                return (
                  <IonItem key={categoryId}>
                    <IonLabel>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                        <span>{label}</span>
                        <span>{Math.round(pct * 100)}%</span>
                      </div>
                      <IonProgressBar value={pct} />
                      <IonNote color="medium">{amountMinor ? `Spent: ${formatMinor(amountMinor, currency)}` : ''}</IonNote>
                    </IonLabel>
                  </IonItem>
                );
              })
            ) : (
              <IonItem>
                <IonLabel className="muted">No expenses yet.</IonLabel>
              </IonItem>
            )}
          </IonList>

          <IonList inset>
            <IonItem>
              <IonLabel>
                <strong>Budgets</strong>
              </IonLabel>
            </IonItem>
            {(budgets ?? []).length ? (
              (budgets ?? []).map((b) => {
                const spent = (txs ?? [])
                  .filter((t) => !t.deletedAt && t.type === 'expense' && t.currency === b.currency && t.categoryId === b.categoryId)
                  .reduce((sum, t) => sum + t.amountMinor, 0);
                const progress = b.amountMinor > 0 ? Math.min(1, spent / b.amountMinor) : 0;
                const c = categoriesById[b.categoryId];
                return (
                  <IonItem key={b.id}>
                    <IonLabel>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                        <span>{c ? `${c.icon} ${c.name}` : 'Unknown category'}</span>
                        <span>
                          {formatMinor(spent, b.currency)} / {formatMinor(b.amountMinor, b.currency)}
                        </span>
                      </div>
                      <IonProgressBar value={progress} />
                    </IonLabel>
                  </IonItem>
                );
              })
            ) : (
              <IonItem>
                <IonLabel className="muted">No budgets set for {month}.</IonLabel>
              </IonItem>
            )}
          </IonList>

          <IonList inset>
            <IonItem>
              <IonLabel>
                <strong>Recent</strong>
              </IonLabel>
            </IonItem>
            {(txs ?? []).slice(0, 5).map((tx: Transaction) => (
              <TransactionListItem key={tx.id} tx={tx} categoriesById={categoriesById} accountsById={accountsById} />
            ))}
            {txs && txs.length === 0 ? (
              <IonItem>
                <IonLabel className="muted">No transactions yet.</IonLabel>
              </IonItem>
            ) : null}
          </IonList>
        </div>
      </IonContent>
    </IonPage>
  );
}
