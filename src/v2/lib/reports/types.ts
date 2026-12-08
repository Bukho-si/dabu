export interface TrialBalanceRow {
  code: string;
  name: string;
  type: 'asset' | 'liability' | 'equity' | 'income' | 'expense';
  debit_minor: number;
  credit_minor: number;
  balance_minor: number;
}

export interface CashBookRow {
  entry_date: string;
  memo: string;
  account_code: string;
  debit_minor: number;
  credit_minor: number;
}

export interface OutstandingLoanRow {
  loan_id: string;
  display_name: string;
  principal_minor: number;
  total_interest_minor: number;
  repaid_principal_minor: number;
  repaid_interest_minor: number;
  remaining_principal_minor: number;
  remaining_interest_minor: number;
  due_on: string;
  status: string;
}

export interface AuditRow {
  created_at: string;
  actor_user_id: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  after: Record<string, unknown> | null;
}

export interface ArrearsRow {
  member_id: string;
  full_name: string;
  line_id: string | null;
  line_name: string | null;
  slots: number;
  missed_cycles_count: number;
  unpaid_cycle_sequences: string[];
  total_arrears_minor: number;
}

export interface ReportsAdapter {
  trialBalance(organizationId: string): Promise<TrialBalanceRow[]>;
  cashBook(organizationId: string): Promise<CashBookRow[]>;
  outstandingLoans(organizationId: string): Promise<OutstandingLoanRow[]>;
  audit(organizationId: string, limit?: number): Promise<AuditRow[]>;
  arrearsRegister(organizationId: string, cycleId?: string): Promise<ArrearsRow[]>;
}
