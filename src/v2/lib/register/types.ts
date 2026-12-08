import type { PaymentMethod } from '@/v2/lib/pool/types';

export type RegisterStatus = 'paid' | 'default' | 'not_due' | 'not_joined';

export interface RegisterRow {
  member_id: string;
  display_name: string;
  phone: string | null;
  joined_at: string;
  line_id: string | null;
  line_name: string | null;
  cycle_id: string;
  cycle_sequence: number;
  due_on: string;
  amount_due_minor: number | null;
  status: RegisterStatus;
}

export interface RegisterAdapter {
  listRegister(organizationId: string): Promise<RegisterRow[]>;
  addMember(organizationId: string, name: string, phone?: string): Promise<string>;
  recordPayment(
    organizationId: string,
    memberId: string,
    amountMinor: number,
    method?: PaymentMethod,
    reference?: string,
  ): Promise<{ receipt_no: string }>;
}
