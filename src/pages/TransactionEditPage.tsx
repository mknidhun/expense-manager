import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonDatetime,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonToggle,
  IonToast,
  IonPage,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import React, { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useHistory, useParams } from 'react-router-dom';

import { db } from '../data/db';
import type { Account, Category, RecurringCadence, Transaction, TransactionType } from '../types';
import { addCadence } from '../utils/dates';
import { newId } from '../utils/id';
import { minorToDecimalString, parseAmountToMinor } from '../utils/money';

export default function TransactionEditPage() {
  const history = useHistory();
  const { id } = useParams<{ id?: string }>();
  const editingId = id;

  const categories = useLiveQuery(() => db.categories.toArray(), []);
  const accounts = useLiveQuery(() => db.accounts.toArray(), []);
  const existingTx = useLiveQuery(() => (editingId ? db.transactions.get(editingId) : undefined), [editingId]);

  const categoriesByType = useMemo(() => {
    const expense = (categories ?? []).filter((c) => !c.archivedAt && (c.type === 'expense' || c.type === 'both'));
    const income = (categories ?? []).filter((c) => !c.archivedAt && (c.type === 'income' || c.type === 'both'));
    return { expense, income };
  }, [categories]);

  const [type, setType] = useState<TransactionType>('expense');
  const [accountId, setAccountId] = useState<string>('');
  const [toAccountId, setToAccountId] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [amountStr, setAmountStr] = useState<string>('');
  const [occurredAt, setOccurredAt] = useState<number>(Date.now());
  const [notes, setNotes] = useState<string>('');
  const [tagsStr, setTagsStr] = useState<string>('');
  const [attachmentId, setAttachmentId] = useState<string | undefined>(undefined);

  const [makeRecurring, setMakeRecurring] = useState(false);
  const [cadence, setCadence] = useState<RecurringCadence>('monthly');
  const [interval, setInterval] = useState(1);

  const [toast, setToast] = useState<string | undefined>(undefined);

  const attachment = useLiveQuery(() => (attachmentId ? db.attachments.get(attachmentId) : undefined), [attachmentId]);

  useEffect(() => {
    if (existingTx) {
      setType(existingTx.type);
      setAccountId(existingTx.accountId);
      setToAccountId(existingTx.toAccountId ?? '');
      setCategoryId(existingTx.categoryId ?? '');
      setAmountStr(minorToDecimalString(existingTx.amountMinor, existingTx.currency));
      setOccurredAt(existingTx.occurredAt);
      setNotes(existingTx.notes ?? '');
      setTagsStr((existingTx.tags ?? []).join(', '));
      setAttachmentId(existingTx.attachmentId);
    }
  }, [existingTx]);

  useEffect(() => {
    if (editingId) return;
    if (accountId) return;
    const first = (accounts ?? []).find((a) => !a.archivedAt);
    if (first) setAccountId(first.id);
  }, [accounts, editingId, accountId]);

  useEffect(() => {
    if (editingId) return;
    if (categoryId) return;
    const first = (categoriesByType[type] ?? [])[0];
    if (first) setCategoryId(first.id);
  }, [categoriesByType, type, editingId, categoryId]);

  const selectedAccount = useMemo(() => (accounts ?? []).find((a) => a.id === accountId), [accounts, accountId]);
  const currency = selectedAccount?.currency ?? 'USD';

  async function onAddReceipt() {
    try {
      const photo = await Camera.getPhoto({
        quality: 80,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt
      });
      if (!photo.dataUrl) return;
      const now = Date.now();
      const attId = newId();
      const mimeType = photo.format ? `image/${photo.format}` : 'image/jpeg';
      await db.attachments.add({
        id: attId,
        kind: 'receipt',
        mimeType,
        dataUrl: photo.dataUrl,
        createdAt: now,
        size: photo.dataUrl.length
      });
      setAttachmentId(attId);
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'Unable to capture receipt');
    }
  }

  async function onRemoveReceipt() {
    if (!attachmentId) return;
    await db.attachments.delete(attachmentId);
    setAttachmentId(undefined);
  }

  async function onSave() {
    if (!accountId) {
      setToast('Pick an account.');
      return;
    }
    if (type === 'transfer' && (!toAccountId || toAccountId === accountId)) {
      setToast('Pick a different destination account.');
      return;
    }
    const amountMinor = parseAmountToMinor(amountStr, currency);
    if (amountMinor === null || amountMinor <= 0) {
      setToast('Enter a valid amount.');
      return;
    }

    const now = Date.now();
    const tags = tagsStr
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const base: Transaction = {
      id: existingTx?.id ?? newId(),
      type,
      accountId,
      toAccountId: type === 'transfer' ? toAccountId : undefined,
      categoryId: type === 'transfer' ? undefined : categoryId || undefined,
      currency,
      amountMinor,
      occurredAt,
      notes: notes.trim() ? notes.trim() : undefined,
      tags: tags.length ? tags : undefined,
      attachmentId,
      createdAt: existingTx?.createdAt ?? now,
      updatedAt: now,
      deletedAt: existingTx?.deletedAt
    };

    await db.transactions.put(base);

    if (makeRecurring) {
      const nextRunAt = addCadence(base.occurredAt, cadence, interval);
      await db.recurringRules.add({
        id: newId(),
        active: true,
        cadence,
        interval,
        nextRunAt,
        template: {
          type: base.type,
          accountId: base.accountId,
          toAccountId: base.toAccountId,
          categoryId: base.categoryId,
          currency: base.currency,
          amountMinor: base.amountMinor,
          notes: base.notes,
          tags: base.tags,
          attachmentId: base.attachmentId
        },
        createdAt: now,
        updatedAt: now
      });
    }

    history.replace('/transactions');
  }

  async function onDelete() {
    if (!existingTx) return;
    await db.transactions.update(existingTx.id, { deletedAt: Date.now(), updatedAt: Date.now() });
    history.replace('/transactions');
  }

  return (
    <IonPage>
      <IonHeader translucent>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/transactions" />
          </IonButtons>
          <IonTitle>{existingTx ? 'Edit transaction' : 'New transaction'}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <div className="app-page">
          <IonList inset>
            <IonItem>
              <IonLabel>Type</IonLabel>
              <IonSelect value={type} interface="popover" onIonChange={(e) => setType(e.detail.value)}>
                <IonSelectOption value="expense">Expense</IonSelectOption>
                <IonSelectOption value="income">Income</IonSelectOption>
                <IonSelectOption value="transfer">Transfer</IonSelectOption>
              </IonSelect>
            </IonItem>

            <IonItem>
              <IonLabel>Account</IonLabel>
              <IonSelect value={accountId} interface="popover" onIonChange={(e) => setAccountId(e.detail.value)}>
                {(accounts ?? [])
                  .filter((a: Account) => !a.archivedAt)
                  .map((a: Account) => (
                    <IonSelectOption key={a.id} value={a.id}>
                      {a.name} ({a.currency})
                    </IonSelectOption>
                  ))}
              </IonSelect>
            </IonItem>

            {type === 'transfer' ? (
              <IonItem>
                <IonLabel>To account</IonLabel>
                <IonSelect value={toAccountId} interface="popover" onIonChange={(e) => setToAccountId(e.detail.value)}>
                  {(accounts ?? [])
                    .filter((a: Account) => !a.archivedAt && a.id !== accountId)
                    .map((a: Account) => (
                      <IonSelectOption key={a.id} value={a.id}>
                        {a.name} ({a.currency})
                      </IonSelectOption>
                    ))}
                </IonSelect>
              </IonItem>
            ) : (
              <IonItem>
                <IonLabel>Category</IonLabel>
                <IonSelect value={categoryId} interface="popover" onIonChange={(e) => setCategoryId(e.detail.value)}>
                  {(categoriesByType[type] ?? []).map((c: Category) => (
                    <IonSelectOption key={c.id} value={c.id}>
                      {c.icon} {c.name}
                    </IonSelectOption>
                  ))}
                </IonSelect>
              </IonItem>
            )}

            <IonItem>
              <IonLabel position="stacked">Amount ({currency})</IonLabel>
              <IonInput value={amountStr} inputMode="decimal" placeholder="0.00" onIonInput={(e) => setAmountStr(String(e.detail.value ?? ''))} />
            </IonItem>

            <IonItem>
              <IonLabel position="stacked">Date</IonLabel>
              <IonDatetime
                value={new Date(occurredAt).toISOString()}
                onIonChange={(e) => {
                  const v = e.detail.value;
                  if (!v) return;
                  setOccurredAt(new Date(String(v)).getTime());
                }}
                presentation="date-time"
              />
            </IonItem>

            <IonItem>
              <IonLabel position="stacked">Notes</IonLabel>
              <IonTextarea
                autoGrow
                value={notes}
                placeholder="Optional note (merchant, memo, etc.)"
                onIonInput={(e) => setNotes(String(e.detail.value ?? ''))}
              />
            </IonItem>

            <IonItem>
              <IonLabel position="stacked">Tags</IonLabel>
              <IonInput
                value={tagsStr}
                placeholder="Comma-separated (e.g., work, reimbursable)"
                onIonInput={(e) => setTagsStr(String(e.detail.value ?? ''))}
              />
            </IonItem>
          </IonList>

          <IonList inset>
            <IonItem>
              <IonLabel>Receipt</IonLabel>
              <IonButton slot="end" fill="outline" onClick={onAddReceipt}>
                Add
              </IonButton>
              {attachmentId ? (
                <IonButton slot="end" fill="clear" color="danger" onClick={onRemoveReceipt}>
                  Remove
                </IonButton>
              ) : null}
            </IonItem>
            {attachment?.dataUrl ? (
              <IonItem lines="none">
                <img
                  src={attachment.dataUrl}
                  alt="Receipt"
                  style={{ width: '100%', maxWidth: 420, borderRadius: 12, margin: '12px auto' }}
                />
              </IonItem>
            ) : null}
          </IonList>

          <IonList inset>
            <IonItem>
              <IonLabel>Make recurring</IonLabel>
              <IonToggle checked={makeRecurring} onIonChange={(e) => setMakeRecurring(e.detail.checked)} />
            </IonItem>
            {makeRecurring ? (
              <>
                <IonItem>
                  <IonLabel>Cadence</IonLabel>
                  <IonSelect value={cadence} interface="popover" onIonChange={(e) => setCadence(e.detail.value)}>
                    <IonSelectOption value="daily">Daily</IonSelectOption>
                    <IonSelectOption value="weekly">Weekly</IonSelectOption>
                    <IonSelectOption value="monthly">Monthly</IonSelectOption>
                    <IonSelectOption value="yearly">Yearly</IonSelectOption>
                  </IonSelect>
                </IonItem>
                <IonItem>
                  <IonLabel position="stacked">Interval</IonLabel>
                  <IonInput
                    value={String(interval)}
                    inputMode="numeric"
                    onIonInput={(e) => setInterval(Math.max(1, Number(e.detail.value ?? 1)))}
                  />
                </IonItem>
              </>
            ) : null}
          </IonList>

          <div className="ion-padding" style={{ display: 'flex', gap: 12 }}>
            <IonButton expand="block" onClick={onSave} style={{ flex: 1 }}>
              Save
            </IonButton>
            {existingTx ? (
              <IonButton expand="block" color="danger" fill="outline" onClick={onDelete}>
                Delete
              </IonButton>
            ) : null}
          </div>
        </div>

        <IonToast isOpen={!!toast} message={toast} duration={2500} onDidDismiss={() => setToast(undefined)} />
      </IonContent>
    </IonPage>
  );
}
