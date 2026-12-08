import type {
  ArrearsRow,
  AuditRow,
  CashBookRow,
  OutstandingLoanRow,
  ReportsAdapter,
  TrialBalanceRow,
} from './types';

export const reportsMockAdapter: ReportsAdapter = {
  async trialBalance(): Promise<TrialBalanceRow[]> {
    return [
      { code: '1010', name: 'Bank', type: 'asset', debit_minor: 200000, credit_minor: 100000, balance_minor: 100000 },
      { code: '2010', name: 'Member savings', type: 'liability', debit_minor: 0, credit_minor: 150000, balance_minor: -150000 },
    ];
  },

  async cashBook(): Promise<CashBookRow[]> {
    return [
      { entry_date: '2026-12-08', memo: 'Contribution verified', account_code: '1020', debit_minor: 5000, credit_minor: 0 },
      { entry_date: '2026-12-08', memo: 'Round payout', account_code: '1020', debit_minor: 0, credit_minor: 5000 },
    ];
  },

  async outstandingLoans(): Promise<OutstandingLoanRow[]> {
    return [
      {
        loan_id: 'loan-1',
        display_name: 'Irene Mpofu',
        principal_minor: 50000,
        total_interest_minor: 5000,
        repaid_principal_minor: 10000,
        repaid_interest_minor: 1000,
        remaining_principal_minor: 40000,
        remaining_interest_minor: 4000,
        due_on: '2026-12-31',
        status: 'active',
      },
    ];
  },

  async audit(): Promise<AuditRow[]> {
    return [
      { created_at: '2026-12-08T09:00:00Z', actor_user_id: null, action: 'cycle.opened', entity: 'cycle', entity_id: 'c1', after: null },
    ];
  },

  async arrearsRegister(): Promise<ArrearsRow[]> {
    return [
      {
        member_id: 'm1',
        full_name: 'Irene Mpofu',
        line_id: 'l2',
        line_name: 'Sipepa Line',
        slots: 1,
        missed_cycles_count: 2,
        unpaid_cycle_sequences: ['3', '4'],
        total_arrears_minor: 10000,
      },
    ];
  },
};
