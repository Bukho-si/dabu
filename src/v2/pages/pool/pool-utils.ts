import type { OrgRole } from '@/v2/lib/types';
import type { PaymentMethod } from '@/v2/lib/pool/types';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bank: 'Bank transfer',
  mobile_money: 'Mobile money',
  cash: 'Cash',
};

export function canOpenCycle(role: OrgRole): boolean {
  return role === 'owner' || role === 'treasurer';
}

export function canVerifyPayments(role: OrgRole): boolean {
  return role === 'owner' || role === 'treasurer' || role === 'verifier';
}

/** Convert the entered major-unit amount to cents without floating-point maths. */
export function parseAmountToMinor(value: string): number | null {
  const normalized = value.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;

  const [major, fraction = ''] = normalized.split('.');
  const minor = Number(major) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(minor) && minor > 0 ? minor : null;
}

/** Display only: all totals are supplied by the server in integer minor units. */
export function formatMoney(amountMinor: number, currency: string): string {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

export function formatDate(value: string): string {
  const date = value.includes('T') ? new Date(value) : new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-ZA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function inputDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
