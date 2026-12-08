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

// Mock pool data for UI work only (VITE_V2_MOCK=1). Never ship this enabled.

const ORG = '00000000-0000-0000-0000-000000000001';
const MEMBER = '00000000-0000-0000-0000-000000000011';

let cycles: Cycle[] = [
  {
    id: '00000000-0000-0000-0000-000000000101',
    organization_id: ORG,
    sequence: 1,
    starts_on: '2026-12-01',
    ends_on: null,
    due_on: '2026-12-07',
    amount_minor: 5000,
    status: 'open',
    created_at: '2026-12-01T08:00:00Z',
  },
];

let obligations: Obligation[] = [
  {
    id: '00000000-0000-0000-0000-000000000201',
    organization_id: ORG,
    member_id: MEMBER,
    cycle_id: cycles[0].id,
    amount_due_minor: 5000,
    due_on: '2026-12-07',
    status: 'open',
    created_at: '2026-12-01T08:00:00Z',
  },
];

let payments: Payment[] = [];

function now(): string {
  return new Date().toISOString();
}

function deriveStatement(): MemberStatement {
  const contributions = payments
    .filter((p) => p.status === 'verified')
    .reduce((sum, p) => sum + p.amount_minor, 0);
  const due = obligations
    .filter((o) => o.status === 'open')
    .reduce((sum, o) => sum + o.amount_due_minor, 0);
  const arrears = Math.max(0, due - contributions);
  return {
    savings_minor: contributions,
    credit_minor: 0,
    savings_balance_minor: contributions,
    advance_credit_minor: 0,
    arrears_minor: arrears,
    contributions_minor: contributions,
    up_to_date: arrears <= 0,
    principal_outstanding_minor: 0,
    interest_outstanding_minor: 0,
    loan_due_on: null,
    loan_is_overdue: false,
    loan_status: null,
  };
}

export const poolMockAdapter: PoolAdapter = {
  async listCycles() {
    return cycles.map((c) => ({ ...c }));
  },

  async listObligations() {
    return obligations.map((o) => ({ ...o }));
  },

  async listPayments() {
    return payments.map((p) => ({ ...p }));
  },

  async memberStatement() {
    return deriveStatement();
  },

  async openCycle(input: OpenCycleInput): Promise<string> {
    const id = crypto.randomUUID();
    cycles.unshift({
      id,
      organization_id: ORG,
      sequence: cycles.length + 1,
      starts_on: input.startsOn,
      ends_on: input.endsOn ?? null,
      due_on: input.dueOn,
      amount_minor: input.amountMinor,
      status: 'open',
      created_at: now(),
    });
    return id;
  },

  async submitPayment(input: SubmitPaymentInput): Promise<string> {
    const id = crypto.randomUUID();
    payments.unshift({
      id,
      organization_id: ORG,
      member_id: MEMBER,
      payer_name: input.payerName ?? null,
      amount_minor: input.amountMinor,
      method: input.method,
      reference: input.reference ?? null,
      proof_path: input.proofPath ?? null,
      status: 'submitted',
      receipt_no: null,
      verified_at: null,
      rejected_reason: null,
      created_at: now(),
    });
    return id;
  },

  async verifyPayment(paymentId: string, _allocations?: VerifyAllocation[]): Promise<VerifyPaymentResult> {
    const payment = payments.find((p) => p.id === paymentId);
    if (!payment) throw new Error('payment not found');
    payment.status = 'verified';
    payment.receipt_no = 'R-00001';
    payment.verified_at = now();
    return { receipt_no: payment.receipt_no, entry_id: crypto.randomUUID() };
  },

  async rejectPayment(paymentId: string, reason: string): Promise<void> {
    const payment = payments.find((p) => p.id === paymentId);
    if (!payment) throw new Error('payment not found');
    payment.status = 'rejected';
    payment.rejected_reason = reason;
  },

  async signedProofUrl(_organizationId: string, paymentId: string): Promise<SignedProof> {
    const payment = payments.find((p) => p.id === paymentId);
    if (!payment) throw new Error('payment not found');
    return { path: payment.proof_path ?? '' };
  },
};
