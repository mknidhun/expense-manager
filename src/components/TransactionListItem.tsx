import { IonItem, IonLabel, IonNote } from '@ionic/react';
import React from 'react';

import type { Account, Category, Transaction } from '../types';
import { formatShortDateTime } from '../utils/dates';
import Amount from './Amount';

export default function TransactionListItem(props: {
  tx: Transaction;
  categoriesById: Record<string, Category | undefined>;
  accountsById: Record<string, Account | undefined>;
}) {
  const category = props.tx.categoryId ? props.categoriesById[props.tx.categoryId] : undefined;
  const account = props.accountsById[props.tx.accountId];

  const primary = category ? `${category.icon} ${category.name}` : props.tx.type === 'transfer' ? '↔ Transfer' : 'Uncategorized';
  const secondaryBits: string[] = [];
  if (account) secondaryBits.push(account.name);
  if (props.tx.notes) secondaryBits.push(props.tx.notes);
  if (props.tx.tags?.length) secondaryBits.push(props.tx.tags.join(', '));

  return (
    <IonItem button detail routerLink={`/tx/${props.tx.id}`}>
      <IonLabel>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline' }}>
          <strong>{primary}</strong>
          <Amount type={props.tx.type} amountMinor={props.tx.amountMinor} currency={props.tx.currency} />
        </div>
        <IonNote color="medium">
          {formatShortDateTime(props.tx.occurredAt)}
          {secondaryBits.length ? ` • ${secondaryBits.join(' • ')}` : ''}
        </IonNote>
      </IonLabel>
    </IonItem>
  );
}

