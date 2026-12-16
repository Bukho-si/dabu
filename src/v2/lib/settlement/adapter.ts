import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type {
  CreditTier,
  DistributeProfitResult,
  ProfitEarned,
  SettleLoanResult,
  SettlementAdapter,
  WriteOffResult,
} from './types';

export const db = supabase as unknown as SupabaseClient;

export const settlementAdapter: SettlementAdapter = {
  async profitEarned(organizationId: string): Promise<ProfitEarned> {
    const { data, error } = await db.rpc('profit_earned', { p_organization: organizationId });
    if (error) throw new Error(error.message);
    return (data ?? [])[0] as ProfitEarned;
  },

  async memberCreditTier(organizationId: string, memberId: string): Promise<CreditTier> {
    const { data, error } = await db.rpc('member_credit_tier', { p_organization: organizationId, p_member: memberId });
    if (error) throw new Error(error.message);
    return (data as CreditTier) ?? 'standard';
  },

  async settleLoanFromSavings(organizationId: string, loanId: string): Promise<SettleLoanResult> {
    const { data, error } = await db.rpc('settle_loan_from_savings', { p_organization: organizationId, p_loan: loanId });
    if (error) throw new Error(error.message);
    return (data ?? [])[0] as SettleLoanResult;
  },

  async writeOffLoan(organizationId: string, loanId: string): Promise<WriteOffResult> {
    const { data, error } = await db.rpc('write_off_loan', { p_organization: organizationId, p_loan: loanId });
    if (error) throw new Error(error.message);
    return (data ?? [])[0] as WriteOffResult;
  },

  async distributeProfit(organizationId: string): Promise<DistributeProfitResult> {
    const { data, error } = await db.rpc('distribute_profit', { p_organization: organizationId });
    if (error) throw new Error(error.message);
    return (data ?? [])[0] as DistributeProfitResult;
  },

  async transferSlot(organizationId: string, fromMemberId: string, toMemberId: string, slots: number, valueMinor: number): Promise<string> {
    const { data, error } = await db.rpc('transfer_slot', {
      p_organization: organizationId,
      p_from_member: fromMemberId,
      p_to_member: toMemberId,
      p_slots: slots,
      p_value_minor: valueMinor,
    });
    if (error) throw new Error(error.message);
    return data as string;
  },

  async recoverBadDebt(organizationId: string, loanId: string, amountMinor: number, collector: string): Promise<string> {
    const { data, error } = await db.rpc('recover_bad_debt', {
      p_organization: organizationId,
      p_loan: loanId,
      p_amount_minor: amountMinor,
      p_collector: collector,
    });
    if (error) throw new Error(error.message);
    return data as string;
  },

  async remitRecovery(organizationId: string, amountMinor: number, channel: string): Promise<void> {
    const { error } = await db.rpc('remit_recovery', {
      p_organization: organizationId,
      p_amount_minor: amountMinor,
      p_channel: channel,
    });
    if (error) throw new Error(error.message);
  },

  async recordBankCharge(organizationId: string, amountMinor: number, reason: string, reference?: string): Promise<string> {
    const { data, error } = await db.rpc('record_bank_charge', {
      p_organization: organizationId,
      p_amount_minor: amountMinor,
      p_reason: reason,
      p_reference: reference ?? null,
    });
    if (error) throw new Error(error.message);
    return data as string;
  },

  async recordBankInterest(organizationId: string, amountMinor: number, reference?: string): Promise<string> {
    const { data, error } = await db.rpc('record_bank_interest', {
      p_organization: organizationId,
      p_amount_minor: amountMinor,
      p_reference: reference ?? null,
    });
    if (error) throw new Error(error.message);
    return data as string;
  },

  async recordUnallocatedDeposit(organizationId: string, amountMinor: number, reference?: string): Promise<string> {
    const { data, error } = await db.rpc('record_unallocated_deposit', {
      p_organization: organizationId,
      p_amount_minor: amountMinor,
      p_reference: reference ?? null,
    });
    if (error) throw new Error(error.message);
    return data as string;
  },

  async reconcileDeposit(
    organizationId: string,
    statementDate: string,
    grossMinor: number,
    chargesMinor: number,
    entryType?: string,
    entryId?: string,
    reference?: string,
  ): Promise<string> {
    const { data, error } = await db.rpc('reconcile_deposit', {
      p_organization: organizationId,
      p_statement_date: statementDate,
      p_gross_minor: grossMinor,
      p_charges_minor: chargesMinor,
      p_entry_type: entryType ?? null,
      p_entry_id: entryId ?? null,
      p_reference: reference ?? null,
    });
    if (error) throw new Error(error.message);
    return data as string;
  },
};
