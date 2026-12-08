import { useQuery } from '@tanstack/react-query';
import { reportsAdapter } from './adapter';
import { reportsMockAdapter } from './mock';
import type { ReportsAdapter } from './types';

const MOCK = import.meta.env.VITE_V2_MOCK === '1';
const adapter: ReportsAdapter = MOCK ? reportsMockAdapter : reportsAdapter;

export function useReports(organizationId: string | undefined) {
  const enabled = Boolean(organizationId);

  const trialBalance = useQuery({
    queryKey: ['v2', 'reports', 'trialBalance', organizationId ?? 'none'],
    queryFn: () => adapter.trialBalance(organizationId!),
    enabled,
  });

  const cashBook = useQuery({
    queryKey: ['v2', 'reports', 'cashBook', organizationId ?? 'none'],
    queryFn: () => adapter.cashBook(organizationId!),
    enabled,
  });

  const outstandingLoans = useQuery({
    queryKey: ['v2', 'reports', 'outstandingLoans', organizationId ?? 'none'],
    queryFn: () => adapter.outstandingLoans(organizationId!),
    enabled,
  });

  const audit = useQuery({
    queryKey: ['v2', 'reports', 'audit', organizationId ?? 'none'],
    queryFn: () => adapter.audit(organizationId!),
    enabled,
  });

  const arrears = useQuery({
    queryKey: ['v2', 'reports', 'arrears', organizationId ?? 'none'],
    queryFn: () => adapter.arrearsRegister(organizationId!),
    enabled,
  });

  return {
    trialBalance: trialBalance.data ?? [],
    cashBook: cashBook.data ?? [],
    outstandingLoans: outstandingLoans.data ?? [],
    audit: audit.data ?? [],
    arrears: arrears.data ?? [],
    isLoading: trialBalance.isLoading || cashBook.isLoading || outstandingLoans.isLoading || audit.isLoading || arrears.isLoading,
    errors: {
      trialBalance: trialBalance.error ?? null,
      cashBook: cashBook.error ?? null,
      outstandingLoans: outstandingLoans.error ?? null,
      audit: audit.error ?? null,
      arrears: arrears.error ?? null,
    },
    isMock: MOCK,
  };
}
