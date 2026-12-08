import type { IssueLoanInput, Loan, RoundKind } from '@/v2/lib/stokfella/types';
import type { OrgRole, OrgTemplate } from '@/v2/lib/types';

export type MoneyChannel = NonNullable<IssueLoanInput['channel']>;

export const CHANNEL_LABELS: Record<MoneyChannel, string> = {
  cash: 'Cash',
  bank: 'Bank transfer',
  mobile_money: 'Mobile money',
};

export const ROUND_KIND_LABELS: Record<RoundKind, string> = {
  cash_pool: 'Cash pool',
  rotating: 'Rotating payout',
};

export const LOAN_STATUS_LABELS: Record<Loan['status'], string> = {
  active: 'Active',
  repaid: 'Repaid',
  defaulted: 'Defaulted',
};

export function isGainSideTemplate(template: OrgTemplate): boolean {
  return template === 'contribution_pool';
}

export function canManageGainMoney(role: OrgRole): boolean {
  return role === 'treasurer' || role === 'vice_treasurer';
}

/** Convert a percentage to integer basis points without floating-point input maths. */
export function parseInterestRateToBps(value: string): number | null {
  const normalized = value.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [percent, fraction = ''] = normalized.split('.');
  const basisPoints = Number(percent) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(basisPoints) ? basisPoints : null;
}

export function formatInterestRate(basisPoints: number): string {
  return `${new Intl.NumberFormat('en-ZA', { maximumFractionDigits: 2 }).format(basisPoints / 100)}%`;
}

function parseNonNegativeMinor(value: string): number | null {
  const normalized = value.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [major, fraction = ''] = normalized.split('.');
  const minor = Number(major) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(minor) ? minor : null;
}

/** Build the RPC's exact integer split; this is payment input, not a balance calculation. */
export function parseRepaymentSplit(principal: string, interest: string): {
  principalMinor: number;
  interestMinor: number;
  amountMinor: number;
} | null {
  const principalMinor = parseNonNegativeMinor(principal);
  const interestMinor = parseNonNegativeMinor(interest);
  if (principalMinor === null || interestMinor === null) return null;
  const amountMinor = principalMinor + interestMinor;
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) return null;
  return { principalMinor, interestMinor, amountMinor };
}
