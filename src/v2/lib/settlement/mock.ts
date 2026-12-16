import type {
  CreditTier,
  DistributeProfitResult,
  ProfitEarned,
  SettleLoanResult,
  SettlementAdapter,
  WriteOffResult,
} from './types';

export const mockSettlementAdapter: SettlementAdapter = {
  async profitEarned(): Promise<ProfitEarned> {
    return { interest_minor: 45000, penalties_minor: 12000, bank_interest_minor: 3000, total_minor: 60000 };
  },
  async memberCreditTier(): Promise<CreditTier> {
    return 'silver';
  },
  async settleLoanFromSavings(): Promise<SettleLoanResult> {
    return { offset_minor: 20000, remaining_principal_minor: 0, waived_interest_minor: 3000 };
  },
  async writeOffLoan(): Promise<WriteOffResult> {
    return { written_off_minor: 15000, recovered_from_savings_minor: 0 };
  },
  async distributeProfit(): Promise<DistributeProfitResult> {
    return { distributed_minor: 60000, member_count: 12 };
  },
  async transferSlot(): Promise<string> {
    return 'transfer-1';
  },
  async recoverBadDebt(): Promise<string> {
    return 'recovery-1';
  },
  async remitRecovery(): Promise<void> {},
  async recordBankCharge(): Promise<string> {
    return 'recon-1';
  },
  async recordBankInterest(): Promise<string> {
    return 'recon-2';
  },
  async recordUnallocatedDeposit(): Promise<string> {
    return 'recon-3';
  },
  async reconcileDeposit(): Promise<string> {
    return 'recon-4';
  },
};
