import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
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

export const db = supabase as unknown as SupabaseClient;

export const stokfellaAdapter: StokfellaAdapter = {
  async listRounds(organizationId: string): Promise<Round[]> {
    const { data, error } = await db.rpc('list_rounds', { p_organization: organizationId });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as Round[];
  },

  async createRound(input: CreateRoundInput): Promise<string> {
    const { data, error } = await db.rpc('create_round', {
      p_organization: input.organizationId,
      p_name: input.name,
      p_kind: input.kind,
      p_purpose: input.purpose ?? 'cash',
      p_frequency: input.frequency ?? 'weekly',
      p_amount_minor: input.amountMinor,
    });
    if (error) throw new Error(error.message);
    return data as unknown as string;
  },

  async closeRound(organizationId: string, roundId: string): Promise<void> {
    const { error } = await db.rpc('close_round', { p_organization: organizationId, p_round: roundId });
    if (error) throw new Error(error.message);
  },

  async listLoans(organizationId: string): Promise<Loan[]> {
    const { data, error } = await db
      .from('org_loans')
      .select('id, member_id, principal_minor, interest_rate_bps, total_interest_minor, issued_on, due_on, status, repaid_principal_minor, repaid_interest_minor')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as Loan[];
  },

  async issueLoan(input: IssueLoanInput): Promise<string> {
    const { data, error } = await db.rpc('issue_loan', {
      p_organization: input.organizationId,
      p_member: input.memberId,
      p_principal_minor: input.principalMinor,
      p_interest_rate_bps: input.interestRateBps,
      p_due_on: input.dueOn,
      p_channel: input.channel ?? 'cash',
    });
    if (error) throw new Error(error.message);
    return data as unknown as string;
  },

  async recordRepayment(input: RecordRepaymentInput): Promise<{ receipt_no: string }> {
    const { data, error } = await db.rpc('record_loan_repayment', {
      p_organization: input.organizationId,
      p_loan: input.loanId,
      p_amount_minor: input.amountMinor,
      p_principal_minor: input.principalMinor,
      p_interest_minor: input.interestMinor,
      p_channel: input.channel ?? 'cash',
    });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return row as { receipt_no: string };
  },

  async recordLoanPenalty(organizationId: string, loanId: string, penaltyMinor: number, memo?: string): Promise<void> {
    const { error } = await db.rpc('record_loan_penalty', {
      p_organization: organizationId,
      p_loan: loanId,
      p_penalty_minor: penaltyMinor,
      p_memo: memo ?? null,
    });
    if (error) throw new Error(error.message);
  },

  async markLoanDefaulted(organizationId: string, loanId: string): Promise<void> {
    const { error } = await db.rpc('mark_loan_defaulted', {
      p_organization: organizationId,
      p_loan: loanId,
    });
    if (error) throw new Error(error.message);
  },

  async loanHistory(organizationId: string, loanId: string): Promise<LoanEvent[]> {
    const { data, error } = await db.rpc('loan_history', {
      p_organization: organizationId,
      p_loan: loanId,
    });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as LoanEvent[];
  },

  async disburse(input: DisburseInput): Promise<{ receipt_no: string }> {
    const { data, error } = await db.rpc('disburse_to_member', {
      p_organization: input.organizationId,
      p_member: input.memberId,
      p_amount_minor: input.amountMinor,
      p_channel: input.channel ?? 'cash',
      p_round: input.roundId ?? null,
      p_reference: input.reference ?? null,
    });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return row as { receipt_no: string };
  },
};
