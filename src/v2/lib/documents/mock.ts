import type {
  DocumentKind,
  DocumentsAdapter,
  GroupDocument,
  GroupRules,
} from './types';

const now = new Date().toISOString();

let documents: GroupDocument[] = [
  {
    id: '00000000-0000-0000-0000-000000000701',
    kind: 'constitution',
    title: 'Masikhalisane Constitution',
    version: 1,
    status: 'active',
    content: 'The society keeps one register per line. Each household contributes toward a funeral when a death occurs.',
    updated_at: now,
  },
];

let rules: GroupRules = {
  cycle_frequency: 'monthly',
  amount_per_member_minor: 5000,
  due_day: 1,
  grace_days: 3,
  late_penalty_minor: 0,
  benefit_minor: 0,
  beneficiary_required: true,
  max_loan_pct_bps: 5000,
  max_loan_term_days: 30,
  loan_interest_model: 'flat_simple',
  loan_late_penalty_minor: 0,
  funeral_benefit_minor: 0,
  funeral_waiting_period_days: 90,
  joining_fee_enabled: false,
  joining_fee_minor: 0,
};

export const documentsMockAdapter: DocumentsAdapter = {
  async listDocuments(): Promise<GroupDocument[]> {
    return documents.map((d) => ({ ...d }));
  },

  async createDocument(_organizationId: string, kind: DocumentKind, title: string, content: string): Promise<string> {
    const id = crypto.randomUUID();
    const version = documents.filter((d) => d.kind === kind).length + 1;
    documents.forEach((d) => { if (d.kind === kind) d.status = 'archived'; });
    documents.unshift({ id, kind, title, version, status: 'active', content, updated_at: new Date().toISOString() });
    return id;
  },

  async archiveDocument(_organizationId: string, documentId: string): Promise<void> {
    const doc = documents.find((d) => d.id === documentId);
    if (doc) doc.status = 'archived';
  },

  async getRules(): Promise<GroupRules> {
    return { ...rules };
  },

  async setRules(_organizationId: string, next: GroupRules): Promise<void> {
    rules = { ...next };
  },
};
