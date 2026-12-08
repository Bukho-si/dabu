import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { onboardingAdapter } from './adapter';
import { onboardingMockAdapter } from './mock';
import type { OnboardingAdapter } from './types';

const MOCK = import.meta.env.VITE_V2_MOCK === '1';
const adapter: OnboardingAdapter = MOCK ? onboardingMockAdapter : onboardingAdapter;

export function useOnboarding(organizationId: string | undefined) {
  const queryClient = useQueryClient();
  const enabled = Boolean(organizationId);

  const setup = useQuery({
    queryKey: ['v2', 'onboarding', 'setup', organizationId ?? 'none'],
    queryFn: () => adapter.setup(organizationId!),
    enabled,
  });

  const lines = useQuery({
    queryKey: ['v2', 'onboarding', 'lines', organizationId ?? 'none'],
    queryFn: () => adapter.listLines(organizationId!),
    enabled,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['v2', 'onboarding'] });

  const createLine = useMutation({
    mutationFn: (name: string) => adapter.createLine(organizationId!, name),
    onSuccess: invalidate,
  });

  const assignLine = useMutation({
    mutationFn: (args: { memberId: string; lineId: string }) =>
      adapter.assignLine(organizationId!, args.memberId, args.lineId),
    onSuccess: invalidate,
  });

  return {
    setup: setup.data ?? null,
    lines: lines.data ?? [],
    isLoading: setup.isLoading || lines.isLoading,
    errors: { setup: setup.error ?? null, lines: lines.error ?? null },
    isMock: MOCK,
    createLine: createLine.mutateAsync,
    assignLine: assignLine.mutateAsync,
  };
}
