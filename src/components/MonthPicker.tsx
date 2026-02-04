import { IonItem, IonLabel, IonSelect, IonSelectOption } from '@ionic/react';
import React from 'react';

import type { MonthKey } from '../types';
import { toMonthKey } from '../utils/dates';

function recentMonths(count: number): MonthKey[] {
  const now = new Date();
  const out: MonthKey[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push(toMonthKey(d.getTime()));
  }
  return out;
}

export default function MonthPicker(props: {
  label?: string;
  value: MonthKey;
  onChange: (value: MonthKey) => void;
  count?: number;
}) {
  const label = props.label ?? 'Month';
  const months = recentMonths(props.count ?? 18);
  return (
    <IonItem>
      <IonLabel>{label}</IonLabel>
      <IonSelect value={props.value} interface="popover" onIonChange={(e) => props.onChange(e.detail.value)}>
        {months.map((m) => (
          <IonSelectOption key={m} value={m}>
            {m}
          </IonSelectOption>
        ))}
      </IonSelect>
    </IonItem>
  );
}

