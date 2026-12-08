import { describe, expect, it } from 'vitest';
import { buildLoanTimeline } from '@/v2/pages/stokfella/loan-history-utils';

describe('buildLoanTimeline', () => {
  it('starts at principal + agreed interest and walks repayments and penalties', () => {
    // R1000 at R100 interest, plus a R50 penalty already folded into total interest
    const loan = { principal_minor: 100000, total_interest_minor: 15000 };
    const t = buildLoanTimeline(loan, [
      { event_date: '2026-01-01', kind: 'repayment', amount_minor: 30000, principal_minor: 27000, interest_minor: 3000, memo: null },
      { event_date: '2026-02-01', kind: 'penalty', amount_minor: 5000, principal_minor: 0, interest_minor: 0, memo: 'late' },
    ]);
    expect(t.opening_minor).toBe(110000);
    expect(t.rows.map((r) => r.balance_after_minor)).toEqual([80000, 85000]);
    expect(t.closing_minor).toBe(85000);
  });
});
