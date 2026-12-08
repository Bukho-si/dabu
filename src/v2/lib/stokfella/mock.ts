import type {
  CreateRoundInput,
  DisburseInput,
  IssueLoanInput,
  Loan,
  LoanEvent,
  RecordRepaymentInput,
  Round,
  StokfellaAdapter,
} from './types';

const now = new Date().toISOString();

let rounds: Round[] = [
  {
    id: '00000000-0000-0000-0000-000000000801',
    name: 'Weekly Grocery Round',
    kind: 'rotating',
    purpose: 'grocery',
    frequency: 'weekly',
    amount_minor: 5000,
    status: 'open',
  },
];

let loans: Loan[] = [];

export const stokfellaMockAdapter: StokfellaAdapter = {
  async listRounds(): Promise<Round[]> {
    return rounds.map((r) => ({ ...r }));
  },

  async createRound(input: CreateRoundInput): Promise<string> {
    const id = crypto.randomUUID();
    rounds.unshift({
      id,
      name: input.name,
      kind: input.kind,
      purpose: input.purpose ?? 'cash',
      frequency: input.frequency ?? 'weekly',
      amount_minor: input.amountMinor,
      status: 'open',
    });
    return id;
  },

  async closeRound(_organizationId: string, roundId: string): Promise<void> {
    const round = rounds.find((r) => r.id === roundId);
    if (round) round.status = 'closed';
  },

  async listLoans(): Promise<Loan[]> {
    return loans.map((l) => ({ ...l }));
  },

  async issueLoan(input: IssueLoanInput): Promise<string> {
    const id = crypto.randomUUID();
    loans.unshift({
      id,
      member_id: input.memberId,
      principal_minor: input.principalMinor,
      interest_rate_bps: input.interestRateBps,
      total_interest_minor: Math.round((input.principalMinor * input.interestRateBps) / 10000),
      issued_on: new Date().toISOString().slice(0, 10),
      due_on: input.dueOn,
      status: 'active',
      repaid_principal_minor: 0,
      repaid_interest_minor: 0,
    });
    return id;
  },

  async recordRepayment(input: RecordRepaymentInput): Promise<{ receipt_no: string }> {
    const loan = loans.find((l) => l.id === input.loanId);
    if (loan) {
      loan.repaid_principal_minor += input.principalMinor;
      loan.repaid_interest_minor += input.interestMinor;
      if (loan.repaid_principal_minor >= loan.principal_minor) loan.status = 'repaid';
    }
    return { receipt_no: 'R-00001' };
  },

  async recordLoanPenalty(_organizationId: string, loanId: string, penaltyMinor: number): Promise<void> {
    const loan = loans.find((l) => l.id === loanId);
    if (loan) loan.total_interest_minor += penaltyMinor;
  },

  async markLoanDefaulted(_organizationId: string, loanId: string): Promise<void> {
    const loan = loans.find((l) => l.id === loanId);
    if (loan) loan.status = 'defaulted';
  },

  async loanHistory(_organizationId: string, loanId: string): Promise<LoanEvent[]> {
    const loan = loans.find((l) => l.id === loanId);
    if (!loan) return [];
    const events: LoanEvent[] = [];
    if (loan.repaid_principal_minor > 0 || loan.repaid_interest_minor > 0) {
      events.push({
        event_date: new Date().toISOString().slice(0, 10),
        kind: 'repayment',
        amount_minor: loan.repaid_principal_minor + loan.repaid_interest_minor,
        principal_minor: loan.repaid_principal_minor,
        interest_minor: loan.repaid_interest_minor,
        memo: null,
      });
    }
    return events;
  },

  async disburse(_input: DisburseInput): Promise<{ receipt_no: string }> {
    return { receipt_no: 'R-00001' };
  },
};
