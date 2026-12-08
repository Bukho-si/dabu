import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type {
  DocumentKind,
  DocumentsAdapter,
  GroupDocument,
  GroupRules,
} from './types';

export const db = supabase as unknown as SupabaseClient;

const DEFAULT_RULES: GroupRules = {
  cycle_frequency: 'monthly',
  amount_per_member_minor: 0,
  due_day: null,
  grace_days: 0,
  late_penalty_minor: 0,
  benefit_minor: 0,
  beneficiary_required: true,
  max_loan_pct_bps: null,
  max_loan_term_days: null,
};

export const documentsAdapter: DocumentsAdapter = {
  async listDocuments(organizationId: string): Promise<GroupDocument[]> {
    const { data, error } = await db.rpc('list_documents', { p_organization: organizationId });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as GroupDocument[];
  },

  async createDocument(organizationId: string, kind: DocumentKind, title: string, content: string): Promise<string> {
    const { data, error } = await db.rpc('create_document', {
      p_organization: organizationId,
      p_kind: kind,
      p_title: title,
      p_content: content,
    });
    if (error) throw new Error(error.message);
    return data as unknown as string;
  },

  async archiveDocument(organizationId: string, documentId: string): Promise<void> {
    const { error } = await db.rpc('archive_document', { p_organization: organizationId, p_document: documentId });
    if (error) throw new Error(error.message);
  },

  async getRules(organizationId: string): Promise<GroupRules> {
    const { data, error } = await db.rpc('get_group_rules', { p_organization: organizationId });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return (row ?? DEFAULT_RULES) as GroupRules;
  },

  async setRules(organizationId: string, rules: GroupRules): Promise<void> {
    const { error } = await db.rpc('set_group_rules', {
      p_organization: organizationId,
      p_cycle_frequency: rules.cycle_frequency,
      p_amount_per_member_minor: rules.amount_per_member_minor,
      p_due_day: rules.due_day,
      p_grace_days: rules.grace_days,
      p_late_penalty_minor: rules.late_penalty_minor,
      p_benefit_minor: rules.benefit_minor,
      p_beneficiary_required: rules.beneficiary_required,
      p_max_loan_pct_bps: rules.max_loan_pct_bps,
      p_max_loan_term_days: rules.max_loan_term_days,
      p_loan_interest_model: rules.loan_interest_model ?? 'flat_simple',
      p_loan_late_penalty_minor: rules.loan_late_penalty_minor ?? 0,
      p_funeral_benefit_minor: rules.funeral_benefit_minor ?? 0,
      p_funeral_waiting_period_days: rules.funeral_waiting_period_days ?? 90,
      p_joining_fee_enabled: rules.joining_fee_enabled ?? false,
      p_joining_fee_minor: rules.joining_fee_minor ?? 0,
    });
    if (error) throw new Error(error.message);
  },
};
