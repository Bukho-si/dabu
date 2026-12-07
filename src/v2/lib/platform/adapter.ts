import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type {
  OperatorRequest,
  PlatformAdapter,
  PlatformOperator,
  PlatformOverview,
} from './types';

export const db = supabase as unknown as SupabaseClient;

export const platformAdapter: PlatformAdapter = {
  async amOperator(userId: string): Promise<boolean> {
    const { data, error } = await db
      .from('platform_operators')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return Boolean(data);
  },

  async overview(): Promise<PlatformOverview> {
    const { data, error } = await db.rpc('platform_overview');
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return (row ?? {
      organizations: 0,
      members: 0,
      verified_payments: 0,
      verified_amount_minor: 0,
      open_cycles: 0,
      pending_requests: 0,
    }) as PlatformOverview;
  },

  async listOperators(): Promise<PlatformOperator[]> {
    const { data, error } = await db.rpc('platform_list_operators');
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as PlatformOperator[];
  },

  async listRequests(): Promise<OperatorRequest[]> {
    const { data, error } = await db.rpc('platform_list_operator_requests');
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as OperatorRequest[];
  },

  async requestOperator(): Promise<string> {
    const { data, error } = await db.rpc('platform_request_operator');
    if (error) throw new Error(error.message);
    return data as unknown as string;
  },

  async reviewRequest(requestId: string, approve: boolean): Promise<void> {
    const { error } = await db.rpc('platform_review_operator_request', {
      p_request: requestId,
      p_approve: approve,
    });
    if (error) throw new Error(error.message);
  },

  async grantOperator(userId: string): Promise<void> {
    const { error } = await db.rpc('platform_grant_operator', { p_user: userId });
    if (error) throw new Error(error.message);
  },

  async revokeOperator(userId: string): Promise<void> {
    const { error } = await db.rpc('platform_revoke_operator', { p_user: userId });
    if (error) throw new Error(error.message);
  },
};
