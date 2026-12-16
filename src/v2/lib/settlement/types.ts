export type CreditTier = 'standard' | 'silver' | 'gold';

export interface ProfitEarned {
  interest_minor: number;
  penalties_minor: number;
  bank_interest_minor: number;
  total_minor: number;
}

export interface SettleLoanResult {
  offset_minor: number;
  remaining_principal_minor: number;
  waived_interest_minor: number;
}

export interface WriteOffResult {
  written_off_minor: number;
  recovered_from_savings_minor: number;
}

export interface DistributeProfitResult {
  distributed_minor: number;
  member_count: number;
}

export interface SettlementAdapter {
  profitEarned(organizationId: string): Promise<ProfitEarned>;
  memberCreditTier(organizationId: string, memberId: string): Promise<CreditTier>;
  settleLoanFromSavings(organizationId: string, loanId: string): Promise<SettleLoanResult>;
  writeOffLoan(organizationId: string, loanId: string): Promise<WriteOffResult>;
  distributeProfit(organizationId: string): Promise<DistributeProfitResult>;
  transferSlot(organizationId: string, fromMemberId: string, toMemberId: string, slots: number, valueMinor: number): Promise<string>;
  recoverBadDebt(organizationId: string, loanId: string, amountMinor: number, collector: string): Promise<string>;
  remitRecovery(organizationId: string, amountMinor: number, channel: string): Promise<void>;
  recordBankCharge(organizationId: string, amountMinor: number, reason: string, reference?: string): Promise<string>;
  recordBankInterest(organizationId: string, amountMinor: number, reference?: string): Promise<string>;
  recordUnallocatedDeposit(organizationId: string, amountMinor: number, reference?: string): Promise<string>;
  reconcileDeposit(
    organizationId: string,
    statementDate: string,
    grossMinor: number,
    chargesMinor: number,
    entryType?: string,
    entryId?: string,
    reference?: string,
  ): Promise<string>;
}
