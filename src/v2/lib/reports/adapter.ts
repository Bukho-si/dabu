import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type {
  ArrearsRow,
  AuditRow,
  CashBookRow,
  OutstandingLoanRow,
  ReportsAdapter,
  TrialBalanceRow,
} from './types';

export const db = supabase as unknown as SupabaseClient;

export const reportsAdapter: ReportsAdapter = {
  async trialBalance(organizationId: string): Promise<TrialBalanceRow[]> {
    const { data, error } = await db.rpc('treasurer_trial_balance', { p_organization: organizationId });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as TrialBalanceRow[];
  },

  async cashBook(organizationId: string): Promise<CashBookRow[]> {
    const { data, error } = await db.rpc('treasurer_cash_book', { p_organization: organizationId });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as CashBookRow[];
  },

  async outstandingLoans(organizationId: string): Promise<OutstandingLoanRow[]> {
    const { data, error } = await db.rpc('treasurer_outstanding_loans', { p_organization: organizationId });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as OutstandingLoanRow[];
  },

  async audit(organizationId: string, limit = 200): Promise<AuditRow[]> {
    const { data, error } = await db.rpc('treasurer_audit', { p_organization: organizationId, p_limit: limit });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as AuditRow[];
  },

  async arrearsRegister(organizationId: string, cycleId?: string): Promise<ArrearsRow[]> {
    const { data, error } = await db.rpc('treasurer_arrears_register', {
      p_organization: organizationId,
      p_cycle: cycleId ?? null,
    });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as ArrearsRow[];
  },
};
