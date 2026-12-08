import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type {
  Cycle,
  MemberStatement,
  Obligation,
  OpenCycleInput,
  Payment,
  PoolAdapter,
  SignedProof,
  SubmitPaymentInput,
  VerifyAllocation,
  VerifyPaymentResult,
} from './types';

// Untyped access to the v2 tables until the generated Database type is refreshed.
export const db = supabase as unknown as SupabaseClient;

export const poolAdapter: PoolAdapter = {
  async listCycles(organizationId: string): Promise<Cycle[]> {
    const { data, error } = await db
      .from('cycles')
      .select('id, organization_id, sequence, starts_on, ends_on, due_on, amount_minor, status, created_at')
      .eq('organization_id', organizationId)
      .order('sequence', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as Cycle[];
  },

  async listObligations(organizationId: string): Promise<Obligation[]> {
    const { data, error } = await db
      .from('obligations')
      .select('id, organization_id, member_id, cycle_id, amount_due_minor, due_on, status, created_at')
      .eq('organization_id', organizationId)
      .order('due_on', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as Obligation[];
  },

  async listPayments(organizationId: string): Promise<Payment[]> {
    const { data, error } = await db
      .from('org_payments')
      .select('id, organization_id, member_id, payer_name, amount_minor, method, reference, proof_path, status, receipt_no, verified_at, rejected_reason, created_at')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as Payment[];
  },

  async memberStatement(organizationId: string): Promise<MemberStatement> {
    const { data, error } = await db.rpc('member_statement', { p_organization: organizationId });
    if (error) throw new Error(error.message);
    const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
    const r = row ?? {};
    return {
      savings_minor: (r.savings_balance_minor as number) ?? 0,
      credit_minor: (r.advance_credit_minor as number) ?? 0,
      savings_balance_minor: (r.savings_balance_minor as number) ?? 0,
      advance_credit_minor: (r.advance_credit_minor as number) ?? 0,
      arrears_minor: (r.arrears_minor as number) ?? 0,
      contributions_minor: (r.contributions_minor as number) ?? 0,
      up_to_date: (r.up_to_date as boolean) ?? true,
      principal_outstanding_minor: (r.principal_outstanding_minor as number) ?? 0,
      interest_outstanding_minor: (r.interest_outstanding_minor as number) ?? 0,
      loan_due_on: (r.loan_due_on as string) ?? null,
      loan_is_overdue: (r.loan_is_overdue as boolean) ?? false,
      loan_status: (r.loan_status as MemberStatement['loan_status']) ?? null,
    };
  },

  async openCycle(input: OpenCycleInput): Promise<string> {
    const { data, error } = await db.rpc('open_cycle', {
      p_organization: input.organizationId,
      p_starts_on: input.startsOn,
      p_due_on: input.dueOn,
      p_amount_minor: input.amountMinor,
      p_ends_on: input.endsOn ?? null,
    });
    if (error) throw new Error(error.message);
    return data as unknown as string;
  },

  async submitPayment(input: SubmitPaymentInput): Promise<string> {
    const { data, error } = await db.rpc('submit_payment', {
      p_organization: input.organizationId,
      p_amount_minor: input.amountMinor,
      p_method: input.method,
      p_reference: input.reference ?? null,
      p_proof_path: input.proofPath ?? null,
      p_payer_name: input.payerName ?? null,
    });
    if (error) throw new Error(error.message);
    return data as unknown as string;
  },

  async verifyPayment(paymentId: string, allocations?: VerifyAllocation[]): Promise<VerifyPaymentResult> {
    const { data, error } = await db.rpc('verify_payment', {
      p_payment: paymentId,
      p_allocations: allocations ?? null,
    });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return row as VerifyPaymentResult;
  },

  async rejectPayment(paymentId: string, reason: string): Promise<void> {
    const { error } = await db.rpc('reject_payment', { p_payment: paymentId, p_reason: reason });
    if (error) throw new Error(error.message);
  },

  async signedProofUrl(organizationId: string, paymentId: string): Promise<SignedProof> {
    const { data, error } = await db.rpc('signed_proof_url', {
      p_organization: organizationId,
      p_payment: paymentId,
    });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return { path: (row as { path: string })?.path ?? '' };
  },
};
