import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { orgAdapter } from './db';
import { mockAdapter } from './mock';
import type {
  CreateInvitationInput,
  CreateOrganizationInput,
  Membership,
  OrgAdapter,
  Organization,
} from './types';

const ACTIVE_ORG_KEY = 'dabu.activeOrganizationId';
const MOCK = import.meta.env.VITE_V2_MOCK === '1';
const adapter: OrgAdapter = MOCK ? mockAdapter : orgAdapter;

const membershipKey = (userId: string | undefined) => ['v2', 'memberships', userId ?? 'anon'] as const;

interface OrgContextValue {
  memberships: Membership[];
  activeOrg: Organization | null;
  activeMembership: Membership | null;
  isLoading: boolean;
  error: Error | null;
  isMock: boolean;
  setActiveOrg: (organizationId: string) => void;
  refresh: () => Promise<void>;
  createOrganization: (input: CreateOrganizationInput) => Promise<string>;
  joinOrganization: (token: string) => Promise<string>;
  createInvitation: (input: CreateInvitationInput) => Promise<string>;
}

const OrgContext = createContext<OrgContextValue | undefined>(undefined);

function readStoredId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_ORG_KEY);
  } catch {
    return null;
  }
}

export function OrgProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(readStoredId);

  const {
    data: memberships = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: membershipKey(user?.id),
    queryFn: () => adapter.listMemberships(user!.id),
    enabled: Boolean(user?.id),
    staleTime: 30_000,
  });

  const activeMembership = useMemo(
    () => memberships.find((m) => m.organization_id === activeId) ?? memberships[0] ?? null,
    [memberships, activeId],
  );

  useEffect(() => {
    if (!activeMembership) return;
    // Keep a valid choice made meanwhile (e.g. a deep link) instead of overwriting it with a stale fallback.
    setActiveId((prev) =>
      prev && memberships.some((m) => m.organization_id === prev) ? prev : activeMembership.organization_id,
    );
    try {
      localStorage.setItem(ACTIVE_ORG_KEY, activeMembership.organization_id);
    } catch {
      // storage can be unavailable in private mode; the in-memory state is enough
    }
  }, [activeMembership, memberships]);

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: membershipKey(user?.id) });
    await refetch();
  }, [queryClient, refetch, user?.id]);

  const createOrganization = useCallback(
    async (input: CreateOrganizationInput) => {
      const id = await adapter.createOrganization(input);
      setActiveId(id);
      await refresh();
      return id;
    },
    [refresh],
  );

  const joinOrganization = useCallback(
    async (token: string) => {
      const id = await adapter.joinOrganization(token);
      setActiveId(id);
      await refresh();
      return id;
    },
    [refresh],
  );

  const createInvitation = useCallback(
    (input: CreateInvitationInput) => adapter.createInvitation(input),
    [],
  );

  const value = useMemo<OrgContextValue>(
    () => ({
      memberships,
      activeOrg: activeMembership?.organization ?? null,
      activeMembership,
      isLoading,
      error: (error as Error | null) ?? null,
      isMock: MOCK,
      setActiveOrg: setActiveId,
      refresh,
      createOrganization,
      joinOrganization,
      createInvitation,
    }),
    [
      memberships,
      activeMembership,
      isLoading,
      error,
      refresh,
      createOrganization,
      joinOrganization,
      createInvitation,
    ],
  );

  return <OrgContext.Provider value={value}>{children}</OrgContext.Provider>;
}

export function useOrg(): OrgContextValue {
  const context = useContext(OrgContext);
  if (!context) throw new Error('useOrg must be used inside OrgProvider');
  return context;
}
