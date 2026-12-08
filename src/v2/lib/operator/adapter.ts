import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { BillingPlan, Invoice, OperatorAdapter, OperatorRole, Subscription, TenantRow } from './types';

export const db = supabase as unknown as SupabaseClient;

export const operatorAdapter: OperatorAdapter = {
  async tenantList(): Promise<TenantRow[]> {
    const { data, error } = await db.rpc('operator_tenant_list');
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as TenantRow[];
  },

  async listPlans(): Promise<BillingPlan[]> {
    const { data, error } = await db.rpc('list_billing_plans');
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as BillingPlan[];
  },

  async listSubscriptions(): Promise<Subscription[]> {
    const { data, error } = await db.rpc('list_subscriptions');
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as Subscription[];
  },

  async listInvoices(organizationId?: string): Promise<Invoice[]> {
    const { data, error } = await db.rpc('list_invoices', { p_org: organizationId ?? null });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as Invoice[];
  },

  async suspendOrganization(organizationId: string): Promise<void> {
    const { error } = await db.rpc('suspend_organization', { p_org: organizationId });
    if (error) throw new Error(error.message);
  },

  async activateOrganization(organizationId: string): Promise<void> {
    const { error } = await db.rpc('activate_organization', { p_org: organizationId });
    if (error) throw new Error(error.message);
  },

  async archiveOrganization(organizationId: string): Promise<void> {
    const { error } = await db.rpc('archive_organization', { p_org: organizationId });
    if (error) throw new Error(error.message);
  },

  async assignSubscription(organizationId: string, planId: string, seatCount: number, nextRenewalOn?: string): Promise<void> {
    const { error } = await db.rpc('assign_subscription', {
      p_org: organizationId,
      p_plan: planId,
      p_seat_count: seatCount,
      p_next_renewal_on: nextRenewalOn ?? null,
    });
    if (error) throw new Error(error.message);
  },

  async recordInvoice(organizationId: string, amountMinor: number, dueOn?: string, reference?: string): Promise<string> {
    const { data, error } = await db.rpc('record_invoice', {
      p_org: organizationId,
      p_amount_minor: amountMinor,
      p_due_on: dueOn ?? null,
      p_reference: reference ?? null,
    });
    if (error) throw new Error(error.message);
    return data as unknown as string;
  },

  async markInvoicePaid(invoiceId: string): Promise<void> {
    const { error } = await db.rpc('mark_invoice_paid', { p_invoice: invoiceId });
    if (error) throw new Error(error.message);
  },

  async setOperatorRole(userId: string, role: OperatorRole): Promise<void> {
    const { error } = await db.rpc('set_operator_role', { p_user: userId, p_role: role });
    if (error) throw new Error(error.message);
  },
};
