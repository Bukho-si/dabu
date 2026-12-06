import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type {
  CreateInvitationInput,
  CreateOrganizationInput,
  Membership,
  OrgAdapter,
} from './types';

// The generated Database type predates v2. Regenerate it once the migration is
// applied, then this cast can be replaced with the typed client.
export const db = supabase as unknown as SupabaseClient;

const MEMBERSHIP_SELECT = `
  id, organization_id, user_id, display_name, role, status, joined_at,
  organization:organizations!inner(id, name, template, country, currency, timezone, status, created_at)
`;

export const orgAdapter: OrgAdapter = {
  async listMemberships(userId: string): Promise<Membership[]> {
    const { data, error } = await db
      .from('organization_members')
      .select(MEMBERSHIP_SELECT)
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('joined_at', { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as Membership[];
  },

  async createOrganization(input: CreateOrganizationInput): Promise<string> {
    const { data, error } = await db.rpc('create_organization', {
      p_name: input.name,
      p_template: input.template,
      p_country: input.country,
      p_currency: input.currency,
      p_timezone: input.timezone,
    });

    if (error) throw new Error(error.message);
    return data as unknown as string;
  },

  async joinOrganization(token: string): Promise<string> {
    const { data, error } = await db.rpc('join_organization', { p_token: token });
    if (error) throw new Error(error.message);
    return data as unknown as string;
  },

  async createInvitation(input: CreateInvitationInput): Promise<string> {
    const { data, error } = await db.rpc('create_invitation', {
      p_organization: input.organizationId,
      p_role: input.role,
      p_days: input.days ?? 14,
      p_max_uses: input.maxUses ?? 1,
    });

    if (error) throw new Error(error.message);
    return data as unknown as string;
  },
};
