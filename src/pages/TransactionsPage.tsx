import {
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonPage,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { addOutline } from 'ionicons/icons';
import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';

import MonthPicker from '../components/MonthPicker';
import TransactionListItem from '../components/TransactionListItem';
import { db } from '../data/db';
import type { Account, Category, MonthKey, Transaction } from '../types';
import { monthKeyToRange, toMonthKey } from '../utils/dates';

export default function TransactionsPage() {
  const [month, setMonth] = useState<MonthKey>(toMonthKey(Date.now()));
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string>('all');
  const [accountId, setAccountId] = useState<string>('all');

  const categories = useLiveQuery(() => db.categories.toArray(), []);
  const accounts = useLiveQuery(() => db.accounts.toArray(), []);

  const txs = useLiveQuery(async () => {
    const { start, endExclusive } = monthKeyToRange(month);
    const rows = await db.transactions.where('occurredAt').between(start, endExclusive, true, false).toArray();
    const q = search.trim().toLowerCase();
    return rows
      .filter((t) => !t.deletedAt)
      .filter((t) => (categoryId === 'all' ? true : t.categoryId === categoryId))
      .filter((t) => (accountId === 'all' ? true : t.accountId === accountId || t.toAccountId === accountId))
      .filter((t) => {
        if (!q) return true;
        const hay = `${t.notes ?? ''} ${(t.tags ?? []).join(' ')}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => b.occurredAt - a.occurredAt);
  }, [month, search, categoryId, accountId]);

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

  return (
    <IonPage>
      <IonHeader translucent>
        <IonToolbar>
          <IonTitle>Transactions</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <div className="app-page">
          <IonList inset>
            <MonthPicker value={month} onChange={setMonth} />
            <IonItem>
              <IonLabel>Category</IonLabel>
              <IonSelect value={categoryId} interface="popover" onIonChange={(e) => setCategoryId(e.detail.value)}>
                <IonSelectOption value="all">All</IonSelectOption>
                {(categories ?? [])
                  .filter((c) => !c.archivedAt)
                  .map((c) => (
                    <IonSelectOption key={c.id} value={c.id}>
                      {c.icon} {c.name}
                    </IonSelectOption>
                  ))}
              </IonSelect>
            </IonItem>
            <IonItem>
              <IonLabel>Account</IonLabel>
              <IonSelect value={accountId} interface="popover" onIonChange={(e) => setAccountId(e.detail.value)}>
                <IonSelectOption value="all">All</IonSelectOption>
                {(accounts ?? [])
                  .filter((a) => !a.archivedAt)
                  .map((a) => (
                    <IonSelectOption key={a.id} value={a.id}>
                      {a.name}
                    </IonSelectOption>
                  ))}
              </IonSelect>
            </IonItem>
          </IonList>

          <div className="ion-padding">
            <IonSearchbar
              value={search}
              onIonInput={(e) => setSearch(String(e.detail.value ?? ''))}
              placeholder="Search notes/tags"
            />
          </div>

          <IonList inset>
            {(txs ?? []).map((tx: Transaction) => (
              <TransactionListItem key={tx.id} tx={tx} categoriesById={categoriesById} accountsById={accountsById} />
            ))}
            {txs && txs.length === 0 ? (
              <IonItem>
                <IonLabel className="muted">No transactions for {month}.</IonLabel>
              </IonItem>
            ) : null}
          </IonList>
        </div>
        <IonFab slot="fixed" vertical="bottom" horizontal="end">
          <IonFabButton routerLink="/tx/new" aria-label="Add transaction">
            <IonIcon icon={addOutline} />
          </IonFabButton>
        </IonFab>
      </IonContent>
    </IonPage>
  );
}
