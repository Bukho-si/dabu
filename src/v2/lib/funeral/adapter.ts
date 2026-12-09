import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type {
  FuneralAdapter,
  FuneralEvent,
  FuneralLine,
  FuneralSummary,
  OpenFuneralInput,
  PublicFuneralEvent,
  RecordFuneralContributionInput,
} from './types';

export const db = supabase as unknown as SupabaseClient;

const EVENT_SELECT = `
  id, organization_id, title, deceased_name, kind, subkind, family_contact_name, family_contact_phone,
  target_per_member_minor, status, public_token, notice_text, deadline_at,
  disbursed_at, disbursed_to_name, disbursed_amount_minor, disbursement_reference, created_at
`;

export const funeralAdapter: FuneralAdapter = {
  async listEvents(organizationId: string): Promise<FuneralEvent[]> {
    const { data, error } = await db
      .from('funeral_events')
      .select(EVENT_SELECT)
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as FuneralEvent[];
  },

  async summary(organizationId: string, eventId: string): Promise<FuneralSummary> {
    const { data, error } = await db.rpc('funeral_event_summary', { p_organization: organizationId, p_event: eventId });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return (row ?? { total_members: 0, paid_members: 0, total_collected_minor: 0, total_disbursed_minor: 0 }) as FuneralSummary;
  },

  async lines(organizationId: string, eventId: string): Promise<FuneralLine[]> {
    const { data, error } = await db.rpc('funeral_event_lines', { p_organization: organizationId, p_event: eventId });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as FuneralLine[];
  },

  async openEvent(input: OpenFuneralInput): Promise<string> {
    const { data, error } = await db.rpc('open_funeral_event', {
      p_organization: input.organizationId,
      p_title: input.title,
      p_deceased_name: input.deceasedName,
      p_target_minor: input.targetMinor,
      p_deadline: input.deadline ?? null,
      p_family_contact_name: input.familyContactName ?? null,
      p_family_contact_phone: input.familyContactPhone ?? null,
      p_notice_text: input.noticeText ?? null,
      p_kind: input.kind ?? 'funeral',
      p_subkind: input.subkind ?? null,
    });
    if (error) throw new Error(error.message);
    return data as unknown as string;
  },

  async recordContribution(input: RecordFuneralContributionInput): Promise<{ receipt_no: string }> {
    const { data, error } = await db.rpc('record_funeral_contribution', {
      p_organization: input.organizationId,
      p_event: input.eventId,
      p_member: input.memberId,
      p_amount_minor: input.amountMinor,
      p_channel: input.channel ?? 'cash',
      p_paid_by: input.paidBy ?? null,
      p_reference: input.reference ?? null,
      p_paid_on: input.paidOn ?? null,
    });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return row as { receipt_no: string };
  },

  async disburse(organizationId: string, eventId: string, recipientName: string, amountMinor: number, reference?: string): Promise<void> {
    const { error } = await db.rpc('disburse_funeral_funds', {
      p_organization: organizationId,
      p_event: eventId,
      p_recipient_name: recipientName,
      p_amount_minor: amountMinor,
      p_reference: reference ?? null,
    });
    if (error) throw new Error(error.message);
  },

  async close(organizationId: string, eventId: string): Promise<void> {
    const { error } = await db.rpc('close_funeral_event', { p_organization: organizationId, p_event: eventId });
    if (error) throw new Error(error.message);
  },

  async publicEvent(token: string): Promise<PublicFuneralEvent> {
    const { data, error } = await db.rpc('get_public_funeral_event', { p_token: token });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return row as PublicFuneralEvent;
  },
};
