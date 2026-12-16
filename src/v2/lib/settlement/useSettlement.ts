import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settlementAdapter } from './adapter';
import { mockSettlementAdapter } from './mock';
import type { SettlementAdapter } from './types';

const MOCK = import.meta.env.VITE_V2_MOCK === '1';
const adapter: SettlementAdapter = MOCK ? mockSettlementAdapter : settlementAdapter;

export function useProfitEarned(organizationId: string | undefined) {
  return useQuery({
    queryKey: ['v2', 'settlement', 'profit', organizationId ?? 'none'],
    queryFn: () => adapter.profitEarned(organizationId!),
    enabled: Boolean(organizationId),
  });
}

export function useMemberCreditTier(organizationId: string | undefined, memberId: string | undefined) {
  return useQuery({
    queryKey: ['v2', 'settlement', 'tier', organizationId ?? 'none', memberId ?? 'none'],
    queryFn: () => adapter.memberCreditTier(organizationId!, memberId!),
    enabled: Boolean(organizationId && memberId),
  });
}

export function useSettlement(organizationId: string | undefined) {
  const queryClient = useQueryClient();
  const enabled = Boolean(organizationId);

  const invalidate = () => {
    if (!organizationId) return;
    queryClient.invalidateQueries({ queryKey: ['v2', 'settlement', organizationId] });
    queryClient.invalidateQueries({ queryKey: ['v2', 'loans', organizationId] });
    queryClient.invalidateQueries({ queryKey: ['v2', 'register', organizationId] });
    queryClient.invalidateQueries({ queryKey: ['v2', 'pool', organizationId] });
  };

  const settleLoan = useMutation({
    mutationFn: (loanId: string) => adapter.settleLoanFromSavings(organizationId!, loanId),
    onSuccess: invalidate,
  });

  const writeOffLoan = useMutation({
    mutationFn: (loanId: string) => adapter.writeOffLoan(organizationId!, loanId),
    onSuccess: invalidate,
  });

  const distributeProfit = useMutation({
    mutationFn: () => adapter.distributeProfit(organizationId!),
    onSuccess: invalidate,
  });

  const transferSlot = useMutation({
    mutationFn: (args: { fromMemberId: string; toMemberId: string; slots: number; valueMinor: number }) =>
      adapter.transferSlot(organizationId!, args.fromMemberId, args.toMemberId, args.slots, args.valueMinor),
    onSuccess: invalidate,
  });

  const recoverBadDebt = useMutation({
    mutationFn: (args: { loanId: string; amountMinor: number; collector: string }) =>
      adapter.recoverBadDebt(organizationId!, args.loanId, args.amountMinor, args.collector),
    onSuccess: invalidate,
  });

  const remitRecovery = useMutation({
    mutationFn: (args: { amountMinor: number; channel: string }) =>
      adapter.remitRecovery(organizationId!, args.amountMinor, args.channel),
    onSuccess: invalidate,
  });

  const recordBankCharge = useMutation({
    mutationFn: (args: { amountMinor: number; reason: string; reference?: string }) =>
      adapter.recordBankCharge(organizationId!, args.amountMinor, args.reason, args.reference),
    onSuccess: invalidate,
  });

  const recordBankInterest = useMutation({
    mutationFn: (args: { amountMinor: number; reference?: string }) =>
      adapter.recordBankInterest(organizationId!, args.amountMinor, args.reference),
    onSuccess: invalidate,
  });

  const recordUnallocatedDeposit = useMutation({
    mutationFn: (args: { amountMinor: number; reference?: string }) =>
      adapter.recordUnallocatedDeposit(organizationId!, args.amountMinor, args.reference),
    onSuccess: invalidate,
  });

  const reconcileDeposit = useMutation({
    mutationFn: (args: { statementDate: string; grossMinor: number; chargesMinor: number; entryType?: string; entryId?: string; reference?: string }) =>
      adapter.reconcileDeposit(organizationId!, args.statementDate, args.grossMinor, args.chargesMinor, args.entryType, args.entryId, args.reference),
    onSuccess: invalidate,
  });

  return {
    enabled,
    isMock: MOCK,
    settleLoan,
    writeOffLoan,
    distributeProfit,
    transferSlot,
    recoverBadDebt,
    remitRecovery,
    recordBankCharge,
    recordBankInterest,
    recordUnallocatedDeposit,
    reconcileDeposit,
  };
}
