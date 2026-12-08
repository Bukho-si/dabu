export type OrgStatus = 'active' | 'suspended' | 'closed';
export type OperatorRole = 'owner' | 'operator' | 'support';

export interface TenantRow {
  id: string;
  name: string;
  template: string;
  country: string;
  status: OrgStatus;
  seat_count: number;
  last_activity_at: string | null;
  plan_name: string | null;
  subscription_status: string | null;
}

export interface BillingPlan {
  id: string;
  name: string;
  min_members: number;
  max_members: number | null;
  price_minor: number;
}

export interface Subscription {
  id: string;
  organization_id: string;
  organization_name: string;
  plan_id: string | null;
  plan_name: string | null;
  seat_count: number;
  status: string;
  next_renewal_on: string | null;
}

export interface Invoice {
  id: string;
  organization_id: string;
  organization_name: string;
  subscription_id: string | null;
  amount_minor: number;
  status: 'pending' | 'paid' | 'void';
  due_on: string | null;
  paid_on: string | null;
  reference: string | null;
  created_at: string;
}

export interface OperatorAdapter {
  tenantList(): Promise<TenantRow[]>;
  listPlans(): Promise<BillingPlan[]>;
  listSubscriptions(): Promise<Subscription[]>;
  listInvoices(organizationId?: string): Promise<Invoice[]>;
  suspendOrganization(organizationId: string): Promise<void>;
  activateOrganization(organizationId: string): Promise<void>;
  archiveOrganization(organizationId: string): Promise<void>;
  assignSubscription(organizationId: string, planId: string, seatCount: number, nextRenewalOn?: string): Promise<void>;
  recordInvoice(organizationId: string, amountMinor: number, dueOn?: string, reference?: string): Promise<string>;
  markInvoicePaid(invoiceId: string): Promise<void>;
  setOperatorRole(userId: string, role: OperatorRole): Promise<void>;
}
