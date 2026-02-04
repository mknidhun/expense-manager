import { IonText } from '@ionic/react';
import React from 'react';

import type { TransactionType } from '../types';
import { formatMinor } from '../utils/money';

export default function Amount(props: { type: TransactionType; amountMinor: number; currency: string }) {
  const sign = props.type === 'income' ? '+' : props.type === 'expense' ? '-' : '';
  const color = props.type === 'income' ? 'success' : props.type === 'expense' ? 'danger' : 'medium';
  return (
    <IonText color={color}>
      <strong>
        {sign}
        {formatMinor(props.amountMinor, props.currency)}
      </strong>
    </IonText>
  );
}

