import type { PaymentMethod } from '@/v2/lib/pool/types';
import type { RegisterAdapter, RegisterRow } from './types';

const now = new Date().toISOString();

const rows: RegisterRow[] = [
  {
    member_id: '00000000-0000-0000-0000-000000000401',
    display_name: 'Debra Sithole',
    phone: null,
    joined_at: now,
    line_id: '00000000-0000-0000-0000-000000000501',
    line_name: 'Nkwalini Line',
    cycle_id: '00000000-0000-0000-0000-000000000101',
    cycle_sequence: 1,
    due_on: '2026-12-07',
    amount_due_minor: 5000,
    status: 'paid',
  },
  {
    member_id: '00000000-0000-0000-0000-000000000402',
    display_name: 'Irene Mpofu',
    phone: null,
    joined_at: now,
    line_id: '00000000-0000-0000-0000-000000000502',
    line_name: 'Sipepa Line',
    cycle_id: '00000000-0000-0000-0000-000000000101',
    cycle_sequence: 1,
    due_on: '2026-12-07',
    amount_due_minor: 5000,
    status: 'default',
  },
  {
    member_id: '00000000-0000-0000-0000-000000000403',
    display_name: 'Mthandazo Hadebe',
    phone: null,
    joined_at: now,
    line_id: '00000000-0000-0000-0000-000000000503',
    line_name: 'Mkhethwa Line',
    cycle_id: '00000000-0000-0000-0000-000000000101',
    cycle_sequence: 1,
    due_on: '2026-12-07',
    amount_due_minor: 5000,
    status: 'not_joined',
  },
];

export const registerMockAdapter: RegisterAdapter = {
  async listRegister(): Promise<RegisterRow[]> {
    return rows.map((r) => ({ ...r }));
  },

  async addMember(_organizationId: string, name: string, phone?: string): Promise<string> {
    const id = crypto.randomUUID();
    rows.push({
      member_id: id,
      display_name: name,
      phone: phone ?? null,
      joined_at: new Date().toISOString(),
      line_id: null,
      line_name: null,
      cycle_id: null,
      cycle_sequence: null,
      due_on: null,
      amount_due_minor: null,
      status: null,
    });
    return id;
  },

  async recordJoiningFee(_organizationId: string, _memberId: string): Promise<{ receipt_no: string }> {
    return { receipt_no: 'R-00001' };
  },

  async setMemberSlots(_organizationId: string, _memberId: string, _slots: number): Promise<void> {
    return;
  },

  async settleMemberExit(
    _organizationId: string,
    memberId: string,
    _reason: 'resigned' | 'deceased' | 'expelled',
  ): Promise<{ payout_minor: number; receipt_no: string }> {
    const idx = rows.findIndex((r) => r.member_id === memberId);
    if (idx >= 0) rows.splice(idx, 1);
    return { payout_minor: 0, receipt_no: 'R-00001' };
  },

  async recordPayment(
    _organizationId: string,
    memberId: string,
    _amountMinor: number,
    _method?: PaymentMethod,
    _reference?: string,
  ): Promise<{ receipt_no: string }> {
    const row = rows.find((r) => r.member_id === memberId);
    if (row) row.status = 'paid';
    return { receipt_no: 'R-00001' };
  },
};
