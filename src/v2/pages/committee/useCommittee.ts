import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { MemberStatus, OrgRole } from '@/v2/lib/types';
import type { AssignableRole, RegisterPrivacy } from './committee-utils';

const db = supabase as unknown as SupabaseClient;

export interface CommitteeLine {
  id: string;
  organization_id: string;
  name: string;
  created_at: string;
}

export interface CommitteeMember {
  id: string;
  organization_id: string;
  user_id: string | null;
  display_name: string;
  phone: string | null;
  role: OrgRole;
  slots?: number;
  status: MemberStatus;
  line_id: string | null;
  joined_at: string;
}

export interface JoinRequest {
  id: string;
  organization_id: string;
  user_id: string;
  display_name: string | null;
  phone: string | null;
  status: 'pending' | 'approved' | 'rejected';
  requested_at: string;
}

function asError(error: unknown): Error | null {
  return error ? (error as Error) : null;
}

/** Page-owned committee adapter: PostgREST reads and the supplied RPC writes. */
export function useCommittee(organizationId: string | undefined) {
  const queryClient = useQueryClient();
  const enabled = Boolean(organizationId);

  const lines = useQuery({
    queryKey: ['v2', 'committee', 'lines', organizationId ?? 'none'],
    queryFn: async () => {
      const { data, error } = await db.from('lines').select('id, organization_id, name, created_at').eq('organization_id', organizationId).order('name');
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as CommitteeLine[];
    },
    enabled,
  });

  const members = useQuery({
    queryKey: ['v2', 'committee', 'members', organizationId ?? 'none'],
    queryFn: async () => {
      const { data, error } = await db
        .from('organization_members')
        .select('id, organization_id, user_id, display_name, phone, role, status, line_id, joined_at, slots')
        .eq('organization_id', organizationId)
        .order('display_name');
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as CommitteeMember[];
    },
    enabled,
  });

  const requests = useQuery({
    queryKey: ['v2', 'committee', 'join-requests', organizationId ?? 'none'],
    queryFn: async () => {
      const { data, error } = await db
        .from('member_join_requests')
        .select('id, organization_id, user_id, display_name, phone, status, requested_at')
        .eq('organization_id', organizationId)
        .eq('status', 'pending')
        .order('requested_at');
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as JoinRequest[];
    },
    enabled,
  });

  const privacy = useQuery({
    queryKey: ['v2', 'committee', 'privacy', organizationId ?? 'none'],
    queryFn: async () => {
      const { data, error } = await db.from('organizations').select('register_privacy').eq('id', organizationId).maybeSingle();
      if (error) throw new Error(error.message);
      return ((data as { register_privacy?: RegisterPrivacy } | null)?.register_privacy ?? 'safe') as RegisterPrivacy;
    },
    enabled,
  });

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['v2', 'committee'] }),
      queryClient.invalidateQueries({ queryKey: ['v2', 'register'] }),
      queryClient.invalidateQueries({ queryKey: ['v2', 'memberships'] }),
    ]);
  };

  const createLine = useMutation({
    mutationFn: async (name: string) => {
      const { data, error } = await db.rpc('create_line', { p_organization: organizationId, p_name: name });
      if (error) throw new Error(error.message);
      return data as unknown as string;
    },
    onSuccess: invalidate,
  });

  const assignLine = useMutation({
    mutationFn: async ({ memberId, lineId }: { memberId: string; lineId: string | null }) => {
      const { error } = await db.rpc('assign_line', { p_organization: organizationId, p_member: memberId, p_line: lineId });
      if (error) throw new Error(error.message);
    },
    onSuccess: invalidate,
  });

  const approveRequest = useMutation({
    mutationFn: async ({ requestId, lineId }: { requestId: string; lineId: string | null }) => {
      const { data, error } = await db.rpc('approve_join_request', { p_request: requestId, p_line: lineId });
      if (error) throw new Error(error.message);
      return data as unknown as string;
    },
    onSuccess: invalidate,
  });

  const rejectRequest = useMutation({
    mutationFn: async ({ requestId, reason }: { requestId: string; reason: string }) => {
      const { error } = await db.rpc('reject_join_request', { p_request: requestId, p_reason: reason });
      if (error) throw new Error(error.message);
    },
    onSuccess: invalidate,
  });

  const setSlots = useMutation({
    mutationFn: async ({ memberId, slots }: { memberId: string; slots: number }) => {
      const { error } = await db.rpc('set_member_slots', { p_organization: organizationId, p_member: memberId, p_slots: slots });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['v2', 'committee'] }),
  });

  const suspendMember = useMutation({
    mutationFn: async (memberId: string) => {
      const { error } = await db.rpc('suspend_member', { p_organization: organizationId, p_member: memberId });
      if (error) throw new Error(error.message);
    },
    onSuccess: invalidate,
  });

  const reinstateMember = useMutation({
    mutationFn: async (memberId: string) => {
      const { error } = await db.rpc('reinstate_member', { p_organization: organizationId, p_member: memberId });
      if (error) throw new Error(error.message);
    },
    onSuccess: invalidate,
  });

  const assignRole = useMutation({
    mutationFn: async ({ memberId, role }: { memberId: string; role: AssignableRole }) => {
      const { error } = await db.rpc('assign_role', { p_organization: organizationId, p_member: memberId, p_role: role });
      if (error) throw new Error(error.message);
    },
    onSuccess: invalidate,
  });

  const setPrivacy = useMutation({
    mutationFn: async (mode: RegisterPrivacy) => {
      const { error } = await db.rpc('set_register_privacy', { p_organization: organizationId, p_mode: mode });
      if (error) throw new Error(error.message);
    },
    onSuccess: invalidate,
  });

  return {
    lines: lines.data ?? [],
    members: members.data ?? [],
    requests: requests.data ?? [],
    registerPrivacy: privacy.data ?? 'safe',
    isLoading: lines.isLoading || members.isLoading || requests.isLoading || privacy.isLoading,
    errors: {
      lines: asError(lines.error),
      members: asError(members.error),
      requests: asError(requests.error),
      privacy: asError(privacy.error),
    },
    refresh: invalidate,
    createLine: createLine.mutateAsync,
    assignLine: assignLine.mutateAsync,
    approveRequest: approveRequest.mutateAsync,
    rejectRequest: rejectRequest.mutateAsync,
    suspendMember: suspendMember.mutateAsync,
    setSlots: setSlots.mutateAsync,
    reinstateMember: reinstateMember.mutateAsync,
    assignRole: assignRole.mutateAsync,
    setPrivacy: setPrivacy.mutateAsync,
  };
}

export type CommitteeState = ReturnType<typeof useCommittee>;
