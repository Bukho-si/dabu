import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { operatorAdapter } from './adapter';
import { operatorMockAdapter } from './mock';
import type { OperatorAdapter, OperatorRole } from './types';

const MOCK = import.meta.env.VITE_V2_MOCK === '1';
const adapter: OperatorAdapter = MOCK ? operatorMockAdapter : operatorAdapter;

export function useOperator() {
  const queryClient = useQueryClient();

  const tenants = useQuery({
    queryKey: ['v2', 'operator', 'tenants'],
    queryFn: () => adapter.tenantList(),
  });

  const plans = useQuery({
    queryKey: ['v2', 'operator', 'plans'],
    queryFn: () => adapter.listPlans(),
  });

  const subscriptions = useQuery({
    queryKey: ['v2', 'operator', 'subscriptions'],
    queryFn: () => adapter.listSubscriptions(),
  });

  const invoices = useQuery({
    queryKey: ['v2', 'operator', 'invoices'],
    queryFn: () => adapter.listInvoices(),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['v2', 'operator'] });

  const suspendOrganization = useMutation({
    mutationFn: (organizationId: string) => adapter.suspendOrganization(organizationId),
    onSuccess: invalidate,
  });

  const activateOrganization = useMutation({
    mutationFn: (organizationId: string) => adapter.activateOrganization(organizationId),
    onSuccess: invalidate,
  });

  const archiveOrganization = useMutation({
    mutationFn: (organizationId: string) => adapter.archiveOrganization(organizationId),
    onSuccess: invalidate,
  });

  const assignSubscription = useMutation({
    mutationFn: (args: { organizationId: string; planId: string; seatCount: number; nextRenewalOn?: string }) =>
      adapter.assignSubscription(args.organizationId, args.planId, args.seatCount, args.nextRenewalOn),
    onSuccess: invalidate,
  });

  const recordInvoice = useMutation({
    mutationFn: (args: { organizationId: string; amountMinor: number; dueOn?: string; reference?: string }) =>
      adapter.recordInvoice(args.organizationId, args.amountMinor, args.dueOn, args.reference),
    onSuccess: invalidate,
  });

  const markInvoicePaid = useMutation({
    mutationFn: (invoiceId: string) => adapter.markInvoicePaid(invoiceId),
    onSuccess: invalidate,
  });

  const setOperatorRole = useMutation({
    mutationFn: (args: { userId: string; role: OperatorRole }) => adapter.setOperatorRole(args.userId, args.role),
    onSuccess: invalidate,
  });

  return {
    tenants: tenants.data ?? [],
    plans: plans.data ?? [],
    subscriptions: subscriptions.data ?? [],
    invoices: invoices.data ?? [],
    isLoading: tenants.isLoading || plans.isLoading || subscriptions.isLoading || invoices.isLoading,
    errors: {
      tenants: tenants.error ?? null,
      plans: plans.error ?? null,
      subscriptions: subscriptions.error ?? null,
      invoices: invoices.error ?? null,
    },
    isMock: MOCK,
    suspendOrganization: suspendOrganization.mutateAsync,
    activateOrganization: activateOrganization.mutateAsync,
    archiveOrganization: archiveOrganization.mutateAsync,
    assignSubscription: assignSubscription.mutateAsync,
    recordInvoice: recordInvoice.mutateAsync,
    markInvoicePaid: markInvoicePaid.mutateAsync,
    setOperatorRole: setOperatorRole.mutateAsync,
  };
}
