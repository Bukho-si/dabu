import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { shellAdapter } from './adapter';
import { shellMockAdapter } from './mock';
import type { ShellAdapter } from './types';

const MOCK = import.meta.env.VITE_V2_MOCK === '1';
const adapter: ShellAdapter = MOCK ? shellMockAdapter : shellAdapter;

export function useGroupsSummary() {
  return useQuery({
    queryKey: ['v2', 'shell', 'groups'],
    queryFn: () => adapter.myGroupsSummary(),
  });
}

export function useEventRegister(organizationId: string | undefined, eventId: string | undefined) {
  return useQuery({
    queryKey: ['v2', 'shell', 'eventRegister', organizationId ?? 'none', eventId ?? 'none'],
    queryFn: () => adapter.eventRegister(organizationId!, eventId!),
    enabled: Boolean(organizationId && eventId),
  });
}

export function useShell(organizationId: string | undefined) {
  const queryClient = useQueryClient();
  const enabled = Boolean(organizationId);

  const activity = useQuery({
    queryKey: ['v2', 'shell', 'activity', organizationId ?? 'none'],
    queryFn: () => adapter.memberActivity(organizationId!),
    enabled,
  });

  const catchUp = useQuery({
    queryKey: ['v2', 'shell', 'catchUp', organizationId ?? 'none'],
    queryFn: () => adapter.memberCatchUp(organizationId!),
    enabled,
  });

  const overview = useQuery({
    queryKey: ['v2', 'shell', 'overview', organizationId ?? 'none'],
    queryFn: () => adapter.officerOverview(organizationId!),
    enabled,
  });

  const statement = useQuery({
    queryKey: ['v2', 'shell', 'statement', organizationId ?? 'none'],
    queryFn: () => adapter.statementExport(organizationId!),
    enabled,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['v2', 'shell'] });

  const setCatchUpFreeze = useMutation({
    mutationFn: (frozen: boolean) => adapter.setCatchUpFreeze(organizationId!, frozen),
    onSuccess: invalidate,
  });

  const importRoster = useMutation({
    mutationFn: (roster: unknown[]) => adapter.importRoster(organizationId!, roster),
    onSuccess: invalidate,
  });

  const importPayments = useMutation({
    mutationFn: (payments: unknown[]) => adapter.importPayments(organizationId!, payments),
    onSuccess: invalidate,
  });

  return {
    activity: activity.data ?? [],
    catchUp: catchUp.data ?? [],
    overview: (overview.data ?? { verify_queue: 0, collected_this_cycle_minor: 0, arrears_total_minor: 0, open_events: 0, catch_up_freeze: false }),
    statement: statement.data ?? [],
    isLoading: activity.isLoading || catchUp.isLoading || overview.isLoading || statement.isLoading,
    activityLoading: activity.isLoading,
    catchUpLoading: catchUp.isLoading,
    overviewLoading: overview.isLoading,
    statementLoading: statement.isLoading,
    errors: {
      activity: activity.error ?? null,
      catchUp: catchUp.error ?? null,
      overview: overview.error ?? null,
      statement: statement.error ?? null,
    },
    isMock: MOCK,
    setCatchUpFreeze: setCatchUpFreeze.mutateAsync,
    importRoster: importRoster.mutateAsync,
    importPayments: importPayments.mutateAsync,
  };
}
