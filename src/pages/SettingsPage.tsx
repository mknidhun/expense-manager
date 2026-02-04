import {
  IonAccordion,
  IonAccordionGroup,
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToggle,
  IonToolbar,
  IonToast,
  IonIcon
} from '@ionic/react';
import { downloadOutline } from 'ionicons/icons';
import React, { useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';

import { exportAll, importAll, parseExportV1 } from '../data/backup';
import { db } from '../data/db';
import { ensureSeeded, setKv } from '../data/seed';
import { useAppCurrency } from '../hooks/useAppCurrency';
import type { Account, AccountType, Category, CategoryType, ExportV1 } from '../types';
import { encryptStringToPayload, decryptPayloadToString, type EncryptedPayloadV1 } from '../utils/crypto';
import { saveTextAsFile } from '../utils/files';
import { newId } from '../utils/id';

export default function SettingsPage() {
  const currency = useAppCurrency();
  const categories = useLiveQuery(() => db.categories.toArray(), []);
  const accounts = useLiveQuery(() => db.accounts.toArray(), []);

  const [toast, setToast] = useState<string | undefined>(undefined);
  const [encrypt, setEncrypt] = useState(true);
  const [passphrase, setPassphrase] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currencyOptions = useMemo(
    () => ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CHF', 'SEK', 'NOK', 'DKK', 'NZD', 'CNY', 'HKD', 'SGD'],
    []
  );

  const accountTypes: AccountType[] = ['cash', 'bank', 'card', 'wallet'];
  const categoryTypes: CategoryType[] = ['expense', 'income', 'both'];

  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountType, setNewAccountType] = useState<AccountType>('cash');
  const [newAccountCurrency, setNewAccountCurrency] = useState(currency);

  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryIcon, setNewCategoryIcon] = useState('🧾');
  const [newCategoryColor, setNewCategoryColor] = useState('#60a5fa');
  const [newCategoryType, setNewCategoryType] = useState<CategoryType>('expense');

  async function onExport() {
    try {
      const backup = await exportAll();
      const plaintext = JSON.stringify(backup, null, 2);
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      if (encrypt) {
        if (!passphrase.trim()) {
          setToast('Enter a passphrase to encrypt.');
          return;
        }
        const payload = await encryptStringToPayload(plaintext, passphrase);
        const envelope = { kind: 'expense-manager-encrypted', payload };
        await saveTextAsFile(`expense-manager-backup-${stamp}.emx`, JSON.stringify(envelope, null, 2), 'application/json');
      } else {
        await saveTextAsFile(`expense-manager-backup-${stamp}.json`, plaintext, 'application/json');
      }
      setToast('Exported backup.');
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'Export failed');
    }
  }

  async function onImportFile(file: File) {
    try {
      const text = await file.text();
      const maybeObj: unknown = JSON.parse(text);
      let exportPayload: ExportV1;
      if (
        typeof maybeObj === 'object' &&
        maybeObj !== null &&
        // @ts-expect-error loose parse
        maybeObj.kind === 'expense-manager-encrypted' &&
        // @ts-expect-error loose parse
        maybeObj.payload
      ) {
        if (!passphrase.trim()) {
          setToast('Enter the passphrase for this encrypted backup.');
          return;
        }
        // @ts-expect-error loose parse
        const payload = maybeObj.payload as EncryptedPayloadV1;
        const plaintext = await decryptPayloadToString(payload, passphrase);
        exportPayload = parseExportV1(plaintext);
      } else {
        exportPayload = parseExportV1(text);
      }

      await importAll(exportPayload);
      await ensureSeeded();
      setToast('Imported backup.');
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'Import failed');
    }
  }

  async function onAddAccount() {
    const name = newAccountName.trim();
    if (!name) return;
    const now = Date.now();
    const account: Account = {
      id: newId(),
      name,
      type: newAccountType,
      currency: (newAccountCurrency || currency).trim() || currency,
      createdAt: now,
      updatedAt: now
    };
    await db.accounts.add(account);
    setNewAccountName('');
    setToast('Account added.');
  }

  async function onArchiveAccount(account: Account) {
    await db.accounts.update(account.id, { archivedAt: Date.now(), updatedAt: Date.now() });
    setToast('Account archived.');
  }

  async function onAddCategory() {
    const name = newCategoryName.trim();
    if (!name) return;
    const now = Date.now();
    const category: Category = {
      id: newId(),
      name,
      icon: (newCategoryIcon || '🧾').trim(),
      color: (newCategoryColor || '#60a5fa').trim(),
      type: newCategoryType,
      createdAt: now,
      updatedAt: now
    };
    await db.categories.add(category);
    setNewCategoryName('');
    setToast('Category added.');
  }

  async function onArchiveCategory(category: Category) {
    await db.categories.update(category.id, { archivedAt: Date.now(), updatedAt: Date.now() });
    setToast('Category archived.');
  }

  return (
    <IonPage>
      <IonHeader translucent>
        <IonToolbar>
          <IonTitle>Settings</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <div className="app-page">
          <IonList inset>
            <IonItem>
              <IonLabel>App currency</IonLabel>
              <IonSelect
                value={currency}
                interface="popover"
                onIonChange={(e) => {
                  const next = String(e.detail.value ?? 'USD');
                  setKv('currency', next).catch(() => {});
                  setNewAccountCurrency(next);
                }}
              >
                {currencyOptions.map((c) => (
                  <IonSelectOption key={c} value={c}>
                    {c}
                  </IonSelectOption>
                ))}
              </IonSelect>
            </IonItem>
            <IonItem lines="none">
              <IonNote color="medium">Currency applies to summaries and new accounts/transactions.</IonNote>
            </IonItem>
          </IonList>

          <IonAccordionGroup>
            <IonAccordion value="accounts">
              <IonItem slot="header">
                <IonLabel>
                  <strong>Accounts</strong>
                </IonLabel>
              </IonItem>
              <div className="ion-padding" slot="content">
                <IonList inset>
                  {(accounts ?? [])
                    .filter((a) => !a.archivedAt)
                    .map((a: Account) => (
                      <IonItem key={a.id}>
                        <IonLabel>
                          {a.name} <IonNote color="medium">({a.type}, {a.currency})</IonNote>
                        </IonLabel>
                        <IonButton slot="end" color="danger" fill="outline" onClick={() => onArchiveAccount(a)}>
                          Archive
                        </IonButton>
                      </IonItem>
                    ))}
                  <IonItem>
                    <IonLabel position="stacked">New account name</IonLabel>
                    <IonInput value={newAccountName} placeholder="e.g., Chase Sapphire" onIonInput={(e) => setNewAccountName(String(e.detail.value ?? ''))} />
                  </IonItem>
                  <IonItem>
                    <IonLabel>Type</IonLabel>
                    <IonSelect value={newAccountType} interface="popover" onIonChange={(e) => setNewAccountType(e.detail.value)}>
                      {accountTypes.map((t) => (
                        <IonSelectOption key={t} value={t}>
                          {t}
                        </IonSelectOption>
                      ))}
                    </IonSelect>
                  </IonItem>
                  <IonItem>
                    <IonLabel>Currency</IonLabel>
                    <IonSelect
                      value={newAccountCurrency}
                      interface="popover"
                      onIonChange={(e) => setNewAccountCurrency(String(e.detail.value ?? currency))}
                    >
                      {currencyOptions.map((c) => (
                        <IonSelectOption key={c} value={c}>
                          {c}
                        </IonSelectOption>
                      ))}
                    </IonSelect>
                  </IonItem>
                  <IonItem lines="none">
                    <IonButton expand="block" onClick={onAddAccount}>
                      Add account
                    </IonButton>
                  </IonItem>
                </IonList>
              </div>
            </IonAccordion>

            <IonAccordion value="categories">
              <IonItem slot="header">
                <IonLabel>
                  <strong>Categories</strong>
                </IonLabel>
              </IonItem>
              <div className="ion-padding" slot="content">
                <IonList inset>
                  {(categories ?? [])
                    .filter((c) => !c.archivedAt)
                    .map((c: Category) => (
                      <IonItem key={c.id}>
                        <IonLabel>
                          <span style={{ color: c.color }}>{c.icon}</span> {c.name}{' '}
                          <IonNote color="medium">({c.type})</IonNote>
                        </IonLabel>
                        <IonButton slot="end" color="danger" fill="outline" onClick={() => onArchiveCategory(c)}>
                          Archive
                        </IonButton>
                      </IonItem>
                    ))}
                  <IonItem>
                    <IonLabel position="stacked">New category name</IonLabel>
                    <IonInput value={newCategoryName} placeholder="e.g., Groceries" onIonInput={(e) => setNewCategoryName(String(e.detail.value ?? ''))} />
                  </IonItem>
                  <IonItem>
                    <IonLabel position="stacked">Icon (emoji)</IonLabel>
                    <IonInput value={newCategoryIcon} onIonInput={(e) => setNewCategoryIcon(String(e.detail.value ?? ''))} />
                  </IonItem>
                  <IonItem>
                    <IonLabel position="stacked">Color (hex)</IonLabel>
                    <IonInput value={newCategoryColor} onIonInput={(e) => setNewCategoryColor(String(e.detail.value ?? ''))} />
                  </IonItem>
                  <IonItem>
                    <IonLabel>Type</IonLabel>
                    <IonSelect value={newCategoryType} interface="popover" onIonChange={(e) => setNewCategoryType(e.detail.value)}>
                      {categoryTypes.map((t) => (
                        <IonSelectOption key={t} value={t}>
                          {t}
                        </IonSelectOption>
                      ))}
                    </IonSelect>
                  </IonItem>
                  <IonItem lines="none">
                    <IonButton expand="block" onClick={onAddCategory}>
                      Add category
                    </IonButton>
                  </IonItem>
                </IonList>
              </div>
            </IonAccordion>

            <IonAccordion value="backup">
              <IonItem slot="header">
                <IonLabel>
                  <strong>Backup & restore</strong>
                </IonLabel>
              </IonItem>
              <div className="ion-padding" slot="content">
                <IonList inset>
                  <IonItem>
                    <IonLabel>Encrypt backups</IonLabel>
                    <IonToggle checked={encrypt} onIonChange={(e) => setEncrypt(e.detail.checked)} />
                  </IonItem>
                  <IonItem>
                    <IonLabel position="stacked">Passphrase</IonLabel>
                    <IonInput
                      value={passphrase}
                      type="password"
                      placeholder={encrypt ? 'Required for encrypted export/import' : 'Optional for encrypted import'}
                      onIonInput={(e) => setPassphrase(String(e.detail.value ?? ''))}
                    />
                  </IonItem>
                  <IonItem lines="none">
                    <IonButton expand="block" onClick={onExport}>
                      <IonIcon slot="start" icon={downloadOutline} />
                      Export backup
                    </IonButton>
                  </IonItem>

                  <IonItem>
                    <IonLabel>Import backup</IonLabel>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,.emx,application/json"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        onImportFile(f).catch(() => {});
                        e.target.value = '';
                      }}
                    />
                  </IonItem>
                  <IonItem lines="none">
                    <IonNote color="medium">
                      Import replaces local data. Export first if you want a rollback.
                    </IonNote>
                  </IonItem>
                </IonList>
              </div>
            </IonAccordion>
          </IonAccordionGroup>
        </div>

        <IonToast isOpen={!!toast} message={toast} duration={2500} onDidDismiss={() => setToast(undefined)} />
      </IonContent>
    </IonPage>
  );
}
