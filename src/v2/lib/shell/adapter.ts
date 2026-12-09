import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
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

export const db = supabase as unknown as SupabaseClient;

export const shellAdapter: ShellAdapter = {
  async myGroupsSummary(): Promise<GroupSummary[]> {
    const { data, error } = await db.rpc('my_groups_summary');
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as GroupSummary[];
  },

  async memberActivity(organizationId: string, from?: string, to?: string): Promise<ActivityRow[]> {
    const { data, error } = await db.rpc('member_activity', {
      p_organization: organizationId,
      p_from: from ?? null,
      p_to: to ?? null,
    });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as ActivityRow[];
  },

  async memberCatchUp(organizationId: string): Promise<CatchUpRow[]> {
    const { data, error } = await db.rpc('member_catch_up', { p_organization: organizationId });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as CatchUpRow[];
  },

  async officerOverview(organizationId: string): Promise<OfficerOverview> {
    const { data, error } = await db.rpc('officer_overview', { p_organization: organizationId });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return (row ?? { verify_queue: 0, collected_this_cycle_minor: 0, arrears_total_minor: 0, open_events: 0, catch_up_freeze: false }) as OfficerOverview;
  },

  async statementExport(organizationId: string, from?: string, to?: string): Promise<StatementRow[]> {
    const { data, error } = await db.rpc('statement_export', {
      p_organization: organizationId,
      p_from: from ?? null,
      p_to: to ?? null,
    });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as StatementRow[];
  },

  async eventRegister(organizationId: string, eventId: string): Promise<EventRegisterRow[]> {
    const { data, error } = await db.rpc('event_register', {
      p_organization: organizationId,
      p_event: eventId,
    });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as EventRegisterRow[];
  },

  async setCatchUpFreeze(organizationId: string, frozen: boolean): Promise<void> {
    const { error } = await db.rpc('set_catch_up_freeze', { p_organization: organizationId, p_frozen: frozen });
    if (error) throw new Error(error.message);
  },

  async importRoster(organizationId: string, roster: unknown[]): Promise<ImportRowResult[]> {
    const { data, error } = await db.rpc('import_roster', { p_organization: organizationId, p_roster: roster });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as ImportRowResult[];
  },

  async importPayments(organizationId: string, payments: unknown[]): Promise<ImportRowResult[]> {
    const { data, error } = await db.rpc('import_payments', { p_organization: organizationId, p_payments: payments });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as ImportRowResult[];
  },
};
