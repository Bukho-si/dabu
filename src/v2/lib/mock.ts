import type {
  CreateInvitationInput,
  CreateOrganizationInput,
  Membership,
  OrgAdapter,
  Organization,
} from './types';

// Mock data for UI work only. Enabled by VITE_V2_MOCK=1. Never enable it in a
// deployed build: it would make screens show groups that do not exist.

const now = new Date().toISOString();

const demoOrganization: Organization = {
  id: '00000000-0000-0000-0000-000000000001',
  name: 'Demo Stokvel',
  template: 'contribution_pool',
  country: 'ZA',
  currency: 'ZAR',
  timezone: 'Africa/Johannesburg',
  status: 'active',
  created_at: now,
};

const memberships: Membership[] = [
  {
    id: '00000000-0000-0000-0000-000000000011',
    organization_id: demoOrganization.id,
    user_id: null,
    display_name: 'Demo Member',
    role: 'owner',
    status: 'active',
    slots: 1,
    joined_at: now,
    organization: demoOrganization,
  },
];

const copy = (membership: Membership): Membership => ({
  ...membership,
  organization: { ...membership.organization },
});

export const mockAdapter: OrgAdapter = {
  async listMemberships(): Promise<Membership[]> {
    return memberships.map(copy);
  },

  async createOrganization(input: CreateOrganizationInput): Promise<string> {
    const id = crypto.randomUUID();

    memberships.unshift({
      id: crypto.randomUUID(),
      organization_id: id,
      user_id: null,
      display_name: 'Demo Member',
      role: 'owner',
      status: 'active',
      slots: 1,
      joined_at: new Date().toISOString(),
      organization: {
        id,
        name: input.name,
        template: input.template,
        country: input.country,
        currency: input.currency,
        timezone: input.timezone,
        status: 'active',
        created_at: new Date().toISOString(),
      },
    });

    return id;
  },

  async joinOrganization(): Promise<string> {
    return demoOrganization.id;
  },

  async createInvitation(_input: CreateInvitationInput): Promise<string> {
    return `DEMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  },
};
