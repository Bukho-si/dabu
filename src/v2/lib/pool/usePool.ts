import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { poolAdapter } from './adapter';
import { poolMockAdapter } from './mock';
import type {
  MemberStatement,
  OpenCycleInput,
  PoolAdapter,
  SubmitPaymentInput,
  VerifyAllocation,
} from './types';

const MOCK = import.meta.env.VITE_V2_MOCK === '1';
const adapter: PoolAdapter = MOCK ? poolMockAdapter : poolAdapter;

function key(organizationId: string | undefined, resource: string) {
  return ['v2', 'pool', resource, organizationId ?? 'none'] as const;
}

export function usePool(organizationId: string | undefined) {
  const queryClient = useQueryClient();
  const enabled = Boolean(organizationId);

  const cycles = useQuery({
    queryKey: key(organizationId, 'cycles'),
    queryFn: () => adapter.listCycles(organizationId!),
    enabled,
  });

  const obligations = useQuery({
    queryKey: key(organizationId, 'obligations'),
    queryFn: () => adapter.listObligations(organizationId!),
    enabled,
  });

  const payments = useQuery({
    queryKey: key(organizationId, 'payments'),
    queryFn: () => adapter.listPayments(organizationId!),
    enabled,
  });

  const statement = useQuery({
    queryKey: key(organizationId, 'statement'),
    queryFn: () => adapter.memberStatement(organizationId!),
    enabled,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['v2', 'pool'] });

  const openCycle = useMutation({
    mutationFn: (input: OpenCycleInput) => adapter.openCycle(input),
    onSuccess: invalidate,
  });

  const submitPayment = useMutation({
    mutationFn: (input: SubmitPaymentInput) => adapter.submitPayment(input),
    onSuccess: invalidate,
  });

  const verifyPayment = useMutation({
    mutationFn: (args: { paymentId: string; allocations?: VerifyAllocation[] }) =>
      adapter.verifyPayment(args.paymentId, args.allocations),
    onSuccess: invalidate,
  });

  const rejectPayment = useMutation({
    mutationFn: (args: { paymentId: string; reason: string }) =>
      adapter.rejectPayment(args.paymentId, args.reason),
    onSuccess: invalidate,
  });

  const signedProofUrl = useMutation({
    mutationFn: (paymentId: string) => adapter.signedProofUrl(organizationId!, paymentId),
  });

  return {
    cycles: cycles.data ?? [],
    obligations: obligations.data ?? [],
    payments: payments.data ?? [],
    statement: (statement.data ?? {
      savings_minor: 0,
      credit_minor: 0,
      savings_balance_minor: 0,
      advance_credit_minor: 0,
      arrears_minor: 0,
      contributions_minor: 0,
      up_to_date: true,
      principal_outstanding_minor: 0,
      interest_outstanding_minor: 0,
      loan_due_on: null,
      loan_is_overdue: false,
      loan_status: null,
    }) as MemberStatement,
    isLoading: cycles.isLoading || obligations.isLoading || payments.isLoading || statement.isLoading,
    errors: {
      cycles: cycles.error ?? null,
      obligations: obligations.error ?? null,
      payments: payments.error ?? null,
      statement: statement.error ?? null,
    },
    isMock: MOCK,
    openCycle: openCycle.mutateAsync,
    submitPayment: submitPayment.mutateAsync,
    verifyPayment: verifyPayment.mutateAsync,
    rejectPayment: rejectPayment.mutateAsync,
    signedProofUrl: signedProofUrl.mutateAsync,
  };
}
