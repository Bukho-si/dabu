export interface GroupSummary {
  organization_id: string;
  organization_name: string;
  template: string;
  role: string;
  status: string;
  weeks_behind: number;
  savings_minor: number;
  benefit_minor: number;
  open_events: number;
  catch_up_freeze: boolean;
}

export interface ActivityRow {
  activity_date: string;
  kind: string;
  direction: 'in' | 'out';
  amount_minor: number;
  receipt_no: string | null;
  proof_available: boolean;
}

export interface CatchUpRow {
  cycle_sequence: number;
  due_on: string;
  amount_due_minor: number;
  paid_minor: number;
  outstanding_minor: number;
}

export interface OfficerOverview {
  verify_queue: number;
  collected_this_cycle_minor: number;
  arrears_total_minor: number;
  open_events: number;
  catch_up_freeze: boolean;
}

export interface StatementRow {
  member_id: string;
  display_name: string;
  line_name: string;
  contributions_minor: number;
  payouts_minor: number;
  savings_minor: number;
}

export interface ImportRowResult {
  row_no: number;
  member_id?: string | null;
  receipt_no?: string | null;
  ok: boolean;
  message: string;
}

export interface EventRegisterRow {
  member_id: string;
  display_name: string;
  phone: string | null;
  line_id: string | null;
  line_name: string;
  amount_minor: number;
  last_paid_at: string | null;
}

export interface ShellAdapter {
  myGroupsSummary(): Promise<GroupSummary[]>;
  memberActivity(organizationId: string, from?: string, to?: string): Promise<ActivityRow[]>;
  memberCatchUp(organizationId: string): Promise<CatchUpRow[]>;
  officerOverview(organizationId: string): Promise<OfficerOverview>;
  statementExport(organizationId: string, from?: string, to?: string): Promise<StatementRow[]>;
  eventRegister(organizationId: string, eventId: string): Promise<EventRegisterRow[]>;
  setCatchUpFreeze(organizationId: string, frozen: boolean): Promise<void>;
  importRoster(organizationId: string, roster: unknown[]): Promise<ImportRowResult[]>;
  importPayments(organizationId: string, payments: unknown[]): Promise<ImportRowResult[]>;
}
