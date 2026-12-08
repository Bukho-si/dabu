import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { Line, OnboardingAdapter, OrganizationSetup } from './types';

export const db = supabase as unknown as SupabaseClient;

export const onboardingAdapter: OnboardingAdapter = {
  async setup(organizationId: string): Promise<OrganizationSetup> {
    const { data, error } = await db.rpc('organization_setup', { p_organization: organizationId });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return (row ?? {
      template: 'contribution_pool',
      member_count: 0,
      line_count: 0,
      committee_assigned: false,
      cycle_count: 0,
      event_count: 0,
      register_privacy: 'safe',
    }) as OrganizationSetup;
  },

  async listLines(organizationId: string): Promise<Line[]> {
    const { data, error } = await db.rpc('list_lines', { p_organization: organizationId });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as Line[];
  },

  async createLine(organizationId: string, name: string): Promise<string> {
    const { data, error } = await db.rpc('create_line', { p_organization: organizationId, p_name: name });
    if (error) throw new Error(error.message);
    return data as unknown as string;
  },

  async assignLine(organizationId: string, memberId: string, lineId: string): Promise<void> {
    const { error } = await db.rpc('assign_line', {
      p_organization: organizationId,
      p_member: memberId,
      p_line: lineId,
    });
    if (error) throw new Error(error.message);
  },
};
