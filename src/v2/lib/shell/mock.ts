import type {
  ActivityRow,
  CatchUpRow,
  EventRegisterRow,
  GroupSummary,
  ImportRowResult,
  OfficerOverview,
  ShellAdapter,
  StatementRow,
} from './types';

const now = new Date().toISOString();

const summary: GroupSummary[] = [
  {
    organization_id: '00000000-0000-0000-0000-000000000001',
    organization_name: 'Masikhalisane',
    template: 'village_funeral',
    role: 'treasurer',
    status: 'active',
    weeks_behind: 0,
    savings_minor: 0,
    benefit_minor: 0,
    open_events: 1,
    catch_up_freeze: false,
  },
];

const activity: ActivityRow[] = [
  { activity_date: '2026-12-08', kind: 'contribution', direction: 'in', amount_minor: 5000, receipt_no: 'R-00001', proof_available: true },
];

const catchUp: CatchUpRow[] = [
  { cycle_sequence: 3, due_on: '2026-12-07', amount_due_minor: 5000, paid_minor: 0, outstanding_minor: 5000 },
];

export const shellMockAdapter: ShellAdapter = {
  async myGroupsSummary(): Promise<GroupSummary[]> {
    return summary.map((s) => ({ ...s }));
  },

  async memberActivity(): Promise<ActivityRow[]> {
    return activity.map((a) => ({ ...a }));
  },

  async memberCatchUp(): Promise<CatchUpRow[]> {
    return catchUp.map((c) => ({ ...c }));
  },

  async officerOverview(): Promise<OfficerOverview> {
    return { verify_queue: 2, collected_this_cycle_minor: 45000, arrears_total_minor: 15000, open_events: 1, catch_up_freeze: false };
  },

  async statementExport(): Promise<StatementRow[]> {
    return [{ member_id: 'm1', display_name: 'Debra Sithole', line_name: 'Nkwalini', contributions_minor: 20000, payouts_minor: 0, savings_minor: 20000 }];
  },

  async eventRegister(): Promise<EventRegisterRow[]> {
    return [{ member_id: 'm1', display_name: 'Debra Sithole', phone: null, line_id: 'l1', line_name: 'Nkwalini', amount_minor: 5000, last_paid_at: '2026-12-08' }];
  },

  async setCatchUpFreeze(): Promise<void> {},

  async importRoster(_organizationId: string, roster: unknown[]): Promise<ImportRowResult[]> {
    return roster.map((_, i) => ({ row_no: i + 1, ok: true, message: 'imported' }));
  },

  async importPayments(_organizationId: string, payments: unknown[]): Promise<ImportRowResult[]> {
    return payments.map((_, i) => ({ row_no: i + 1, ok: true, receipt_no: 'R-00001', message: 'imported' }));
  },
};
