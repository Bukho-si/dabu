export type DocumentKind = 'constitution' | 'rules' | 'notice';
export type DocumentStatus = 'draft' | 'active' | 'archived';

export interface GroupDocument {
  id: string;
  kind: DocumentKind;
  title: string;
  version: number;
  status: DocumentStatus;
  content: string;
  updated_at: string;
}

export interface GroupRules {
  cycle_frequency: string;
  amount_per_member_minor: number;
  due_day: number | null;
  grace_days: number;
  late_penalty_minor: number;
  benefit_minor: number;
  beneficiary_required: boolean;
  max_loan_pct_bps?: number | null;
  max_loan_term_days?: number | null;
  loan_interest_model?: 'flat_simple' | 'monthly_accruing';
  loan_late_penalty_minor?: number;
  funeral_benefit_minor?: number;
  funeral_waiting_period_days?: number;
  joining_fee_enabled?: boolean;
  joining_fee_minor?: number;
}

export interface DocumentsAdapter {
  listDocuments(organizationId: string): Promise<GroupDocument[]>;
  createDocument(organizationId: string, kind: DocumentKind, title: string, content: string): Promise<string>;
  archiveDocument(organizationId: string, documentId: string): Promise<void>;
  getRules(organizationId: string): Promise<GroupRules>;
  setRules(organizationId: string, rules: GroupRules): Promise<void>;
}
