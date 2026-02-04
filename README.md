# Expense Manager (Hybrid)

Local‑first expense manager built with Ionic + React + Capacitor (web + iOS + Android).

## Features

- Local-first storage (IndexedDB via Dexie) with offline PWA support
- Transactions: expenses, income, transfers; notes + tags; month filtering
- Receipt capture (Camera prompt) + thumbnail preview
- Monthly budgets per category + progress tracking
- Recurring rules (auto-add on app start when due)
- Backup/export and restore/import
  - Plain JSON (`.json`)
  - Encrypted backup (`.emx`, PBKDF2 + AES‑GCM)

## Quickstart

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## iOS/Android (Capacitor)

```bash
npm run build
npm run cap:sync
npm run cap:add:ios     # first time
npm run cap:add:android # first time
npm run cap:open:ios
npm run cap:open:android
```

## Notes

- Backups are local and not synced by default.
- Import replaces local data; export first if you want a rollback.
