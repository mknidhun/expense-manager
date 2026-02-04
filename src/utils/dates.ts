import type { MonthKey, TimestampMs } from '../types';

export function toMonthKey(ts: TimestampMs): MonthKey {
  const d = new Date(ts);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0') as MonthKey extends `${number}-${infer M}` ? M : never;
  return `${year}-${month}` as MonthKey;
}

export function monthKeyToRange(month: MonthKey): { start: TimestampMs; endExclusive: TimestampMs } {
  const [yearStr, monthStr] = month.split('-');
  const year = Number(yearStr);
  const m = Number(monthStr) - 1;
  const start = new Date(year, m, 1, 0, 0, 0, 0).getTime();
  const endExclusive = new Date(year, m + 1, 1, 0, 0, 0, 0).getTime();
  return { start, endExclusive };
}

export function addCadence(ts: TimestampMs, cadence: 'daily' | 'weekly' | 'monthly' | 'yearly', interval: number): TimestampMs {
  const d = new Date(ts);
  if (cadence === 'daily') d.setDate(d.getDate() + interval);
  if (cadence === 'weekly') d.setDate(d.getDate() + 7 * interval);
  if (cadence === 'monthly') d.setMonth(d.getMonth() + interval);
  if (cadence === 'yearly') d.setFullYear(d.getFullYear() + interval);
  return d.getTime();
}

export function formatShortDateTime(ts: TimestampMs): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ts));
}

