import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { stokfellaAdapter } from './adapter';
import { stokfellaMockAdapter } from './mock';
import type {
  CreateRoundInput,
  DisburseInput,
  IssueLoanInput,
  RecordRepaymentInput,
  StokfellaAdapter,
} from './types';

const MOCK = import.meta.env.VITE_V2_MOCK === '1';
const adapter: StokfellaAdapter = MOCK ? stokfellaMockAdapter : stokfellaAdapter;

export function useLoanHistory(organizationId: string | undefined, loanId: string | undefined) {
  return useQuery({
    queryKey: ['v2', 'stokfella', 'loanHistory', organizationId ?? 'none', loanId ?? 'none'],
    queryFn: () => adapter.loanHistory(organizationId!, loanId!),
    enabled: Boolean(organizationId && loanId),
  });
}

export function useStokfella(organizationId: string | undefined) {
  const queryClient = useQueryClient();
  const enabled = Boolean(organizationId);

  const rounds = useQuery({
    queryKey: ['v2', 'stokfella', 'rounds', organizationId ?? 'none'],
    queryFn: () => adapter.listRounds(organizationId!),
    enabled,
  });

  const loans = useQuery({
    queryKey: ['v2', 'stokfella', 'loans', organizationId ?? 'none'],
    queryFn: () => adapter.listLoans(organizationId!),
    enabled,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['v2', 'stokfella'] });

  const createRound = useMutation({
    mutationFn: (input: CreateRoundInput) => adapter.createRound(input),
    onSuccess: invalidate,
  });

  const closeRound = useMutation({
    mutationFn: (roundId: string) => adapter.closeRound(organizationId!, roundId),
    onSuccess: invalidate,
  });

  const issueLoan = useMutation({
    mutationFn: (input: IssueLoanInput) => adapter.issueLoan(input),
    onSuccess: invalidate,
  });

  const recordRepayment = useMutation({
    mutationFn: (input: RecordRepaymentInput) => adapter.recordRepayment(input),
    onSuccess: invalidate,
  });

  const recordLoanPenalty = useMutation({
    mutationFn: (args: { loanId: string; penaltyMinor: number; memo?: string }) =>
      adapter.recordLoanPenalty(organizationId!, args.loanId, args.penaltyMinor, args.memo),
    onSuccess: invalidate,
  });

  const markLoanDefaulted = useMutation({
    mutationFn: (loanId: string) => adapter.markLoanDefaulted(organizationId!, loanId),
    onSuccess: invalidate,
  });

  const disburse = useMutation({
    mutationFn: (input: DisburseInput) => adapter.disburse(input),
    onSuccess: invalidate,
  });

  return {
    rounds: rounds.data ?? [],
    loans: loans.data ?? [],
    isLoading: rounds.isLoading || loans.isLoading,
    errors: { rounds: rounds.error ?? null, loans: loans.error ?? null },
    isMock: MOCK,
    createRound: createRound.mutateAsync,
    closeRound: closeRound.mutateAsync,
    issueLoan: issueLoan.mutateAsync,
    recordRepayment: recordRepayment.mutateAsync,
    recordLoanPenalty: recordLoanPenalty.mutateAsync,
    markLoanDefaulted: markLoanDefaulted.mutateAsync,
    disburse: disburse.mutateAsync,
  };
}
