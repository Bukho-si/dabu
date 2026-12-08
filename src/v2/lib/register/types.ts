import type { PaymentMethod } from '@/v2/lib/pool/types';

export type RegisterStatus = 'paid' | 'default' | 'not_due' | 'not_joined';

export interface RegisterRow {
  member_id: string;
  display_name: string;
  phone: string | null;
  joined_at: string;
  line_id: string | null;
  line_name: string | null;
  cycle_id: string | null;
  cycle_sequence: number | null;
  due_on: string | null;
  amount_due_minor: number | null;
  status: RegisterStatus | null;
}

export interface RegisterAdapter {
  listRegister(organizationId: string): Promise<RegisterRow[]>;
  addMember(organizationId: string, name: string, phone?: string, joinedOn?: string | null): Promise<string>;
  recordJoiningFee(organizationId: string, memberId: string, channel?: PaymentMethod): Promise<{ receipt_no: string }>;
  setMemberSlots(organizationId: string, memberId: string, slots: number): Promise<void>;
  settleMemberExit(
    organizationId: string,
    memberId: string,
    reason: 'resigned' | 'deceased' | 'expelled',
    offsetLoan?: boolean,
    openFuneralEvent?: boolean,
    channel?: 'cash' | 'bank' | 'mobile_money',
  ): Promise<{ payout_minor: number; receipt_no: string }>;
  recordPayment(
    organizationId: string,
    memberId: string,
    amountMinor: number,
    method?: PaymentMethod,
    reference?: string,
    paidOn?: string | null,
  ): Promise<{ receipt_no: string }>;
}
