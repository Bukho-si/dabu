import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { registerAdapter } from './adapter';
import { registerMockAdapter } from './mock';
import type { PaymentMethod } from '@/v2/lib/pool/types';
import type { RegisterAdapter } from './types';

const MOCK = import.meta.env.VITE_V2_MOCK === '1';
const adapter: RegisterAdapter = MOCK ? registerMockAdapter : registerAdapter;

export function useRegister(organizationId: string | undefined) {
  const queryClient = useQueryClient();
  const enabled = Boolean(organizationId);

  const register = useQuery({
    queryKey: ['v2', 'register', organizationId ?? 'none'],
    queryFn: () => adapter.listRegister(organizationId!),
    enabled,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['v2', 'register'] });

  const addMember = useMutation({
    mutationFn: (args: { name: string; phone?: string; joinedOn?: string | null }) =>
      adapter.addMember(organizationId!, args.name, args.phone, args.joinedOn),
    onSuccess: invalidate,
  });

  const recordJoiningFee = useMutation({
    mutationFn: (args: { memberId: string; channel?: PaymentMethod }) =>
      adapter.recordJoiningFee(organizationId!, args.memberId, args.channel),
    onSuccess: invalidate,
  });

  const setMemberSlots = useMutation({
    mutationFn: (args: { memberId: string; slots: number }) =>
      adapter.setMemberSlots(organizationId!, args.memberId, args.slots),
    onSuccess: invalidate,
  });

  const settleMemberExit = useMutation({
    mutationFn: (args: { memberId: string; reason: 'resigned' | 'deceased' | 'expelled'; offsetLoan?: boolean; openFuneralEvent?: boolean; channel?: 'cash' | 'bank' | 'mobile_money' }) =>
      adapter.settleMemberExit(organizationId!, args.memberId, args.reason, args.offsetLoan, args.openFuneralEvent, args.channel),
    onSuccess: invalidate,
  });

  const recordPayment = useMutation({
    mutationFn: (args: { memberId: string; amountMinor: number; method?: PaymentMethod; reference?: string; paidOn?: string | null }) =>
      adapter.recordPayment(organizationId!, args.memberId, args.amountMinor, args.method, args.reference, args.paidOn),
    onSuccess: invalidate,
  });

  return {
    rows: register.data ?? [],
    isLoading: register.isLoading,
    error: register.error ?? null,
    isMock: MOCK,
    addMember: addMember.mutateAsync,
    recordJoiningFee: recordJoiningFee.mutateAsync,
    setMemberSlots: setMemberSlots.mutateAsync,
    settleMemberExit: settleMemberExit.mutateAsync,
    recordPayment: recordPayment.mutateAsync,
  };
}
