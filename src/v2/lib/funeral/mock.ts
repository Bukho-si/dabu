import type {
  FuneralAdapter,
  FuneralEvent,
  FuneralLine,
  FuneralSummary,
  OpenFuneralInput,
  PublicFuneralEvent,
  RecordFuneralContributionInput,
} from './types';

const now = new Date().toISOString();
const ORG = '00000000-0000-0000-0000-000000000001';

const events: FuneralEvent[] = [
  {
    id: '00000000-0000-0000-0000-000000000601',
    organization_id: ORG,
    title: 'Funeral for Mr. Ndlovu',
    deceased_name: 'Mr. Ndlovu',
    kind: 'funeral',
    subkind: null,
    family_contact_name: 'Thandeka Ndlovu',
    family_contact_phone: '+27 00 000 0000',
    target_per_member_minor: 5000,
    status: 'collecting',
    public_token: 'demo-public-token',
    notice_text: 'The village mourns the loss of Mr. Ndlovu. Each household contributes R50.',
    deadline_at: '2026-12-20T12:00:00Z',
    disbursed_at: null,
    disbursed_to_name: null,
    disbursed_amount_minor: 0,
    disbursement_reference: null,
    created_at: now,
  },
];

const lines: FuneralLine[] = [
  { line_id: '00000000-0000-0000-0000-000000000501', line_name: 'Nkwalini Line', member_count: 120, paid_count: 40, collected_minor: 200000 },
  { line_id: '00000000-0000-0000-0000-000000000502', line_name: 'Sipepa Line', member_count: 110, paid_count: 38, collected_minor: 190000 },
  { line_id: '00000000-0000-0000-0000-000000000503', line_name: 'Mkhethwa Line', member_count: 90, paid_count: 30, collected_minor: 150000 },
];

export const funeralMockAdapter: FuneralAdapter = {
  async listEvents(): Promise<FuneralEvent[]> {
    return events.map((e) => ({ ...e }));
  },

  async summary(): Promise<FuneralSummary> {
    return {
      total_members: 320,
      paid_members: 108,
      total_collected_minor: 540000,
      total_disbursed_minor: 0,
    };
  },

  async lines(): Promise<FuneralLine[]> {
    return lines.map((l) => ({ ...l }));
  },

  async openEvent(input: OpenFuneralInput): Promise<string> {
    const id = crypto.randomUUID();
    events.unshift({
      id,
      organization_id: ORG,
      title: input.title,
      deceased_name: input.deceasedName,
      kind: input.kind ?? 'funeral',
      subkind: input.subkind ?? null,
      family_contact_name: input.familyContactName ?? null,
      family_contact_phone: input.familyContactPhone ?? null,
      target_per_member_minor: input.targetMinor,
      status: 'collecting',
      public_token: crypto.randomUUID(),
      notice_text: input.noticeText ?? null,
      deadline_at: input.deadline ?? null,
      disbursed_at: null,
      disbursed_to_name: null,
      disbursed_amount_minor: 0,
      disbursement_reference: null,
      created_at: new Date().toISOString(),
    });
    return id;
  },

  async recordContribution(_input: RecordFuneralContributionInput): Promise<{ receipt_no: string }> {
    return { receipt_no: 'R-00001' };
  },

  async disburse(_organizationId: string, eventId: string, recipientName: string, amountMinor: number, _reference?: string): Promise<void> {
    const event = events.find((e) => e.id === eventId);
    if (!event) throw new Error('event not found');
    event.status = 'disbursed';
    event.disbursed_at = new Date().toISOString();
    event.disbursed_to_name = recipientName;
    event.disbursed_amount_minor += amountMinor;
  },

  async close(_organizationId: string, eventId: string): Promise<void> {
    const event = events.find((e) => e.id === eventId);
    if (!event) throw new Error('event not found');
    event.status = 'closed';
  },

  async publicEvent(): Promise<PublicFuneralEvent> {
    return {
      society_name: 'Masikhalisane',
      title: 'Funeral for Mr. Ndlovu',
      deceased_name: 'Mr. Ndlovu',
      family_contact_name: 'Thandeka Ndlovu',
      family_contact_phone: '+27 00 000 0000',
      target_per_member_minor: 5000,
      deadline_at: '2026-12-20T12:00:00Z',
      status: 'collecting',
      total_members: 320,
      paid_members: 108,
      total_collected_minor: 540000,
      notice_text: 'Each household contributes R50.',
      deposit_instructions: 'Bank: Dabu Village Fund — 12345678 — Branch 000000',
    };
  },
};
