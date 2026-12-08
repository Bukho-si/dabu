export type PaymentMethod = 'bank' | 'mobile_money' | 'cash';
export type PaymentStatus = 'submitted' | 'verified' | 'rejected';
export type CycleStatus = 'open' | 'closed';
export type ObligationStatus = 'open' | 'paid' | 'waived';

export interface Cycle {
  id: string;
  organization_id: string;
  sequence: number;
  starts_on: string;
  ends_on: string | null;
  due_on: string;
  amount_minor: number;
  status: CycleStatus;
  created_at: string;
}

export interface Obligation {
  id: string;
  organization_id: string;
  member_id: string;
  cycle_id: string;
  amount_due_minor: number;
  due_on: string;
  status: ObligationStatus;
  created_at: string;
}

export interface Payment {
  id: string;
  organization_id: string;
  member_id: string;
  payer_name: string | null;
  amount_minor: number;
  method: PaymentMethod;
  reference: string | null;
  proof_path: string | null;
  status: PaymentStatus;
  receipt_no: string | null;
  verified_at: string | null;
  rejected_reason: string | null;
  created_at: string;
}

export interface MemberStatement {
  /** @deprecated alias of savings_balance_minor */
  savings_minor: number;
  /** @deprecated alias of advance_credit_minor */
  credit_minor: number;
  savings_balance_minor: number;
  advance_credit_minor: number;
  arrears_minor: number;
  contributions_minor: number;
  up_to_date: boolean;
  principal_outstanding_minor: number;
  interest_outstanding_minor: number;
  loan_due_on: string | null;
  loan_is_overdue: boolean;
  loan_status: 'active' | 'repaid' | 'defaulted' | null;
}

export interface OpenCycleInput {
  organizationId: string;
  startsOn: string;
  dueOn: string;
  amountMinor: number;
  endsOn?: string | null;
}

export interface SubmitPaymentInput {
  organizationId: string;
  amountMinor: number;
  method: PaymentMethod;
  reference?: string;
  proofPath?: string;
  payerName?: string;
}

export interface VerifyAllocation {
  obligation_id: string;
  amount_minor: number;
}

export interface VerifyPaymentResult {
  receipt_no: string;
  entry_id: string;
}

export interface SignedProof {
  path: string;
}

export interface PoolAdapter {
  listCycles(organizationId: string): Promise<Cycle[]>;
  listObligations(organizationId: string): Promise<Obligation[]>;
  listPayments(organizationId: string): Promise<Payment[]>;
  memberStatement(organizationId: string): Promise<MemberStatement>;
  openCycle(input: OpenCycleInput): Promise<string>;
  submitPayment(input: SubmitPaymentInput): Promise<string>;
  verifyPayment(paymentId: string, allocations?: VerifyAllocation[]): Promise<VerifyPaymentResult>;
  rejectPayment(paymentId: string, reason: string): Promise<void>;
  signedProofUrl(organizationId: string, paymentId: string): Promise<SignedProof>;
}
