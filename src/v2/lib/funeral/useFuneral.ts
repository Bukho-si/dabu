import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { funeralAdapter } from './adapter';
import { funeralMockAdapter } from './mock';
import type {
  FuneralAdapter,
  OpenFuneralInput,
  RecordFuneralContributionInput,
} from './types';

const MOCK = import.meta.env.VITE_V2_MOCK === '1';
const adapter: FuneralAdapter = MOCK ? funeralMockAdapter : funeralAdapter;

export function useFuneral(organizationId: string | undefined, eventId?: string | undefined) {
  const queryClient = useQueryClient();
  const enabled = Boolean(organizationId);

  const events = useQuery({
    queryKey: ['v2', 'funeral', 'events', organizationId ?? 'none'],
    queryFn: () => adapter.listEvents(organizationId!),
    enabled,
  });

  const summary = useQuery({
    queryKey: ['v2', 'funeral', 'summary', eventId ?? 'none'],
    queryFn: () => adapter.summary(organizationId!, eventId!),
    enabled: enabled && Boolean(eventId),
  });

  const lines = useQuery({
    queryKey: ['v2', 'funeral', 'lines', eventId ?? 'none'],
    queryFn: () => adapter.lines(organizationId!, eventId!),
    enabled: enabled && Boolean(eventId),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['v2', 'funeral'] });

  const openEvent = useMutation({
    mutationFn: (input: OpenFuneralInput) => adapter.openEvent(input),
    onSuccess: invalidate,
  });

  const recordContribution = useMutation({
    mutationFn: (input: RecordFuneralContributionInput) => adapter.recordContribution(input),
    onSuccess: invalidate,
  });

  const disburse = useMutation({
    mutationFn: (args: { eventId: string; recipientName: string; amountMinor: number; reference?: string }) =>
      adapter.disburse(organizationId!, args.eventId, args.recipientName, args.amountMinor, args.reference),
    onSuccess: invalidate,
  });

  const close = useMutation({
    mutationFn: (targetEventId: string) => adapter.close(organizationId!, targetEventId),
    onSuccess: invalidate,
  });

  const activeEvent = events.data?.find((e) => e.status === 'collecting') ?? null;

  return {
    events: events.data ?? [],
    activeEvent,
    summary: summary.data ?? null,
    lines: lines.data ?? [],
    isLoading: events.isLoading || (Boolean(eventId) && (summary.isLoading || lines.isLoading)),
    errors: {
      events: events.error ?? null,
      summary: summary.error ?? null,
      lines: lines.error ?? null,
    },
    isMock: MOCK,
    openEvent: openEvent.mutateAsync,
    recordContribution: recordContribution.mutateAsync,
    disburse: disburse.mutateAsync,
    close: close.mutateAsync,
  };
}
