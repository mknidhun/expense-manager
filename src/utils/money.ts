export function currencyFractionDigits(currency: string): number {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
  } catch {
    return 2;
  }
}

export function formatMinor(amountMinor: number, currency: string): string {
  const digits = currencyFractionDigits(currency);
  const value = amountMinor / Math.pow(10, digits);
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value);
}

export function minorToDecimalString(amountMinor: number, currency: string): string {
  const digits = currencyFractionDigits(currency);
  return (amountMinor / Math.pow(10, digits)).toFixed(digits);
}

export function parseAmountToMinor(amount: string, currency: string): number | null {
  const digits = currencyFractionDigits(currency);
  const normalized = amount.trim().replace(/,/g, '');
  if (!normalized) return null;
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value)) return null;
  const scaled = Math.round(value * Math.pow(10, digits));
  return Math.abs(scaled);
}
