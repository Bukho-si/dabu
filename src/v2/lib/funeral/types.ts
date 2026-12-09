export type FuneralStatus = 'collecting' | 'disbursed' | 'closed';
export type FuneralChannel = 'cash' | 'bank' | 'mobile_money';
export type FuneralKind = 'funeral' | 'emergency';

export interface FuneralEvent {
  id: string;
  organization_id: string;
  title: string;
  deceased_name: string;
  kind: FuneralKind;
  subkind: string | null;
  family_contact_name: string | null;
  family_contact_phone: string | null;
  target_per_member_minor: number;
  status: FuneralStatus;
  public_token: string;
  notice_text: string | null;
  deadline_at: string | null;
  disbursed_at: string | null;
  disbursed_to_name: string | null;
  disbursed_amount_minor: number;
  disbursement_reference: string | null;
  created_at: string;
}

export interface FuneralSummary {
  total_members: number;
  paid_members: number;
  total_collected_minor: number;
  total_disbursed_minor: number;
}

export interface FuneralLine {
  line_id: string | null;
  line_name: string;
  member_count: number;
  paid_count: number;
  collected_minor: number;
}

export interface PublicFuneralEvent {
  society_name: string;
  title: string;
  deceased_name: string;
  family_contact_name: string | null;
  family_contact_phone: string | null;
  target_per_member_minor: number;
  deadline_at: string | null;
  status: FuneralStatus;
  total_members: number;
  paid_members: number;
  total_collected_minor: number;
  notice_text: string | null;
  deposit_instructions: string | null;
}

export interface OpenFuneralInput {
  organizationId: string;
  title: string;
  deceasedName: string;
  targetMinor: number;
  kind?: FuneralKind;
  subkind?: string;
  deadline?: string | null;
  familyContactName?: string;
  familyContactPhone?: string;
  noticeText?: string;
}

export interface RecordFuneralContributionInput {
  organizationId: string;
  eventId: string;
  memberId: string;
  amountMinor: number;
  channel?: FuneralChannel;
  paidBy?: string;
  reference?: string;
  paidOn?: string | null;
}

export interface FuneralAdapter {
  listEvents(organizationId: string): Promise<FuneralEvent[]>;
  summary(organizationId: string, eventId: string): Promise<FuneralSummary>;
  lines(organizationId: string, eventId: string): Promise<FuneralLine[]>;
  openEvent(input: OpenFuneralInput): Promise<string>;
  recordContribution(input: RecordFuneralContributionInput): Promise<{ receipt_no: string }>;
  disburse(organizationId: string, eventId: string, recipientName: string, amountMinor: number, reference?: string): Promise<void>;
  close(organizationId: string, eventId: string): Promise<void>;
  publicEvent(token: string): Promise<PublicFuneralEvent>;
}
