import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../data/db';

export function useAppCurrency(): string {
  const currency = useLiveQuery(async () => {
    const row = await db.kv.get('currency');
    const value = row?.value;
    return typeof value === 'string' && value ? value : 'USD';
  }, []);

  return currency ?? 'USD';
}

