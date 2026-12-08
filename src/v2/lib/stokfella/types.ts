export type RoundKind = 'cash_pool' | 'rotating';
export type RoundStatus = 'open' | 'closed';

export interface Round {
  id: string;
  name: string;
  kind: RoundKind;
  purpose: string;
  frequency: string;
  amount_minor: number;
  status: RoundStatus;
}

export interface Loan {
  id: string;
  member_id: string;
  principal_minor: number;
  interest_rate_bps: number;
  total_interest_minor: number;
  issued_on: string;
  due_on: string;
  status: 'active' | 'repaid' | 'defaulted';
  repaid_principal_minor: number;
  repaid_interest_minor: number;
}

export interface LoanEvent {
  event_date: string;
  kind: 'repayment' | 'penalty';
  amount_minor: number;
  principal_minor: number;
  interest_minor: number;
  memo: string | null;
}

export interface CreateRoundInput {
  organizationId: string;
  name: string;
  kind: RoundKind;
  purpose?: string;
  frequency?: string;
  amountMinor: number;
}

export interface IssueLoanInput {
  organizationId: string;
  memberId: string;
  principalMinor: number;
  interestRateBps: number;
  dueOn: string;
  channel?: 'cash' | 'bank' | 'mobile_money';
}

export interface RecordRepaymentInput {
  organizationId: string;
  loanId: string;
  amountMinor: number;
  principalMinor: number;
  interestMinor: number;
  channel?: 'cash' | 'bank' | 'mobile_money';
}

export interface DisburseInput {
  organizationId: string;
  memberId: string;
  amountMinor: number;
  channel?: 'cash' | 'bank' | 'mobile_money';
  roundId?: string | null;
  reference?: string;
}

export interface StokfellaAdapter {
  listRounds(organizationId: string): Promise<Round[]>;
  createRound(input: CreateRoundInput): Promise<string>;
  closeRound(organizationId: string, roundId: string): Promise<void>;
  listLoans(organizationId: string): Promise<Loan[]>;
  issueLoan(input: IssueLoanInput): Promise<string>;
  recordRepayment(input: RecordRepaymentInput): Promise<{ receipt_no: string }>;
  recordLoanPenalty(organizationId: string, loanId: string, penaltyMinor: number, memo?: string): Promise<void>;
  markLoanDefaulted(organizationId: string, loanId: string): Promise<void>;
  loanHistory(organizationId: string, loanId: string): Promise<LoanEvent[]>;
  disburse(input: DisburseInput): Promise<{ receipt_no: string }>;
}
