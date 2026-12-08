import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { PaymentMethod } from '@/v2/lib/pool/types';
import type { RegisterAdapter, RegisterRow } from './types';

export const db = supabase as unknown as SupabaseClient;

export const registerAdapter: RegisterAdapter = {
  async listRegister(organizationId: string): Promise<RegisterRow[]> {
    const { data, error } = await db.rpc('member_register', { p_organization: organizationId });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as RegisterRow[];
  },

  async addMember(organizationId: string, name: string, phone?: string, joinedOn?: string | null): Promise<string> {
    const { data, error } = await db.rpc('add_member', {
      p_organization: organizationId,
      p_name: name,
      p_phone: phone ?? null,
      p_joined_on: joinedOn ?? null,
    });
    if (error) throw new Error(error.message);
    return data as unknown as string;
  },

  async recordJoiningFee(organizationId: string, memberId: string, channel: PaymentMethod = 'cash'): Promise<{ receipt_no: string }> {
    const { data, error } = await db.rpc('record_joining_fee', {
      p_organization: organizationId,
      p_member: memberId,
      p_channel: channel,
    });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return row as { receipt_no: string };
  },

  async setMemberSlots(organizationId: string, memberId: string, slots: number): Promise<void> {
    const { error } = await db.rpc('set_member_slots', {
      p_organization: organizationId,
      p_member: memberId,
      p_slots: slots,
    });
    if (error) throw new Error(error.message);
  },

  async settleMemberExit(
    organizationId: string,
    memberId: string,
    reason: 'resigned' | 'deceased' | 'expelled',
    offsetLoan = false,
    openFuneralEvent = false,
    channel: 'cash' | 'bank' | 'mobile_money' = 'cash',
  ): Promise<{ payout_minor: number; receipt_no: string }> {
    const { data, error } = await db.rpc('settle_member_exit', {
      p_organization: organizationId,
      p_member: memberId,
      p_reason: reason,
      p_offset_loan: offsetLoan,
      p_open_funeral_event: openFuneralEvent,
      p_channel: channel,
    });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return row as { payout_minor: number; receipt_no: string };
  },

  async recordPayment(
    organizationId: string,
    memberId: string,
    amountMinor: number,
    method: PaymentMethod = 'cash',
    reference?: string,
    paidOn?: string | null,
  ): Promise<{ receipt_no: string }> {
    const { data, error } = await db.rpc('record_payment', {
      p_organization: organizationId,
      p_member: memberId,
      p_amount_minor: amountMinor,
      p_method: method,
      p_reference: reference ?? null,
      p_paid_on: paidOn ?? null,
    });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return row as { receipt_no: string };
  },
};
