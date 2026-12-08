import type { Loan, LoanEvent } from '@/v2/lib/stokfella/types';

export interface LoanTimelineRow extends LoanEvent { balance_after_minor: number }

/**
 * Walks the server's loan_history rows in order. Penalties are already folded
 * into total_interest_minor by record_loan_penalty, so the opening balance is
 * principal + agreed interest (total minus penalties); each penalty adds, each
 * repayment subtracts. Display only — never written back.
 */
export function buildLoanTimeline(loan: Pick<Loan, 'principal_minor' | 'total_interest_minor'>, events: LoanEvent[]) {
  const penalties = events.filter((e) => e.kind === 'penalty').reduce((s, e) => s + (e.amount_minor ?? 0), 0);
  const opening = loan.principal_minor + loan.total_interest_minor - penalties;
  let balance = opening;
  const rows: LoanTimelineRow[] = events.map((e) => {
    balance += e.kind === 'penalty' ? (e.amount_minor ?? 0) : -(e.amount_minor ?? 0);
    return { ...e, balance_after_minor: balance };
  });
  return { opening_minor: opening, rows, closing_minor: balance };
}
