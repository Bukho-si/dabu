import type { BillingPlan, Invoice, OperatorAdapter, Subscription, TenantRow } from './types';

const now = new Date().toISOString();

const tenants: TenantRow[] = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Masikhalisane',
    template: 'village_funeral',
    country: 'ZA',
    status: 'active',
    seat_count: 320,
    last_activity_at: now,
    plan_name: 'Enterprise',
    subscription_status: 'active',
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    name: 'Family Burial Society',
    template: 'burial_society',
    country: 'ZA',
    status: 'active',
    seat_count: 24,
    last_activity_at: now,
    plan_name: 'Medium',
    subscription_status: 'active',
  },
];

const plans: BillingPlan[] = [
  { id: 'p1', name: 'Small', min_members: 1, max_members: 20, price_minor: 15000 },
  { id: 'p2', name: 'Medium', min_members: 21, max_members: 50, price_minor: 35000 },
  { id: 'p3', name: 'Large', min_members: 51, max_members: 100, price_minor: 65000 },
  { id: 'p4', name: 'Enterprise', min_members: 101, max_members: null, price_minor: 95000 },
];

export const operatorMockAdapter: OperatorAdapter = {
  async tenantList(): Promise<TenantRow[]> {
    return tenants.map((t) => ({ ...t }));
  },

  async listPlans(): Promise<BillingPlan[]> {
    return plans.map((p) => ({ ...p }));
  },

  async listSubscriptions(): Promise<Subscription[]> {
    return tenants
      .filter((t) => t.subscription_status)
      .map((t) => ({
        id: t.id,
        organization_id: t.id,
        organization_name: t.name,
        plan_id: null,
        plan_name: t.plan_name,
        seat_count: t.seat_count,
        status: t.subscription_status ?? 'trial',
        next_renewal_on: null,
      }));
  },

  async listInvoices(): Promise<Invoice[]> {
    return [
      {
        id: 'inv-1',
        organization_id: tenants[0].id,
        organization_name: tenants[0].name,
        subscription_id: null,
        amount_minor: 95000,
        status: 'paid',
        due_on: '2026-12-01',
        paid_on: '2026-12-01',
        reference: 'MASI-2026-12',
        created_at: now,
      },
    ];
  },

  async suspendOrganization(organizationId: string): Promise<void> {
    const t = tenants.find((x) => x.id === organizationId);
    if (t) t.status = 'suspended';
  },

  async activateOrganization(organizationId: string): Promise<void> {
    const t = tenants.find((x) => x.id === organizationId);
    if (t) t.status = 'active';
  },

  async archiveOrganization(organizationId: string): Promise<void> {
    const t = tenants.find((x) => x.id === organizationId);
    if (t) t.status = 'closed';
  },

  async assignSubscription(organizationId: string, planId: string, seatCount: number): Promise<void> {
    const t = tenants.find((x) => x.id === organizationId);
    if (t) {
      t.plan_name = plans.find((p) => p.id === planId)?.name ?? null;
      t.subscription_status = 'active';
      t.seat_count = seatCount;
    }
  },

  async recordInvoice(): Promise<string> {
    return crypto.randomUUID();
  },

  async markInvoicePaid(): Promise<void> {},

  async setOperatorRole(): Promise<void> {},
};
