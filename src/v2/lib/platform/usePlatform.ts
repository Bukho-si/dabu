import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { platformAdapter } from './adapter';
import { platformMockAdapter } from './mock';
import type { PlatformAdapter } from './types';

const MOCK = import.meta.env.VITE_V2_MOCK === '1';
const adapter: PlatformAdapter = MOCK ? platformMockAdapter : platformAdapter;

export function usePlatform() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  const isOperator = useQuery({
    queryKey: ['v2', 'platform', 'me', userId ?? 'anon'],
    queryFn: () => adapter.amOperator(userId!),
    enabled: Boolean(userId),
  });

  const overview = useQuery({
    queryKey: ['v2', 'platform', 'overview'],
    queryFn: () => adapter.overview(),
    enabled: isOperator.data === true,
  });

  const operators = useQuery({
    queryKey: ['v2', 'platform', 'operators'],
    queryFn: () => adapter.listOperators(),
    enabled: isOperator.data === true,
  });

  const requests = useQuery({
    queryKey: ['v2', 'platform', 'requests'],
    queryFn: () => adapter.listRequests(),
    enabled: isOperator.data === true,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['v2', 'platform'] });

  const requestOperator = useMutation({
    mutationFn: () => adapter.requestOperator(),
    onSuccess: invalidate,
  });

  const reviewRequest = useMutation({
    mutationFn: (args: { requestId: string; approve: boolean }) =>
      adapter.reviewRequest(args.requestId, args.approve),
    onSuccess: invalidate,
  });

  const grantOperator = useMutation({
    mutationFn: (targetUserId: string) => adapter.grantOperator(targetUserId),
    onSuccess: invalidate,
  });

  const revokeOperator = useMutation({
    mutationFn: (targetUserId: string) => adapter.revokeOperator(targetUserId),
    onSuccess: invalidate,
  });

  return {
    isOperator: isOperator.data ?? false,
    isLoading: isOperator.isLoading,
    overview: overview.data ?? null,
    operators: operators.data ?? [],
    requests: requests.data ?? [],
    errors: {
      isOperator: isOperator.error ?? null,
      overview: overview.error ?? null,
      operators: operators.error ?? null,
      requests: requests.error ?? null,
    },
    isMock: MOCK,
    requestOperator: requestOperator.mutateAsync,
    reviewRequest: reviewRequest.mutateAsync,
    grantOperator: grantOperator.mutateAsync,
    revokeOperator: revokeOperator.mutateAsync,
  };
}
