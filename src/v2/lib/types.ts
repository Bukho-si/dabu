export type OrgTemplate = 'contribution_pool' | 'burial_society' | 'village_funeral';

export type OrgRole =
  | 'owner'
  | 'chairperson'
  | 'vice_chairperson'
  | 'secretary'
  | 'vice_secretary'
  | 'treasurer'
  | 'vice_treasurer'
  | 'committee_member'
  | 'verifier'
  | 'member';

export type MemberStatus = 'active' | 'suspended' | 'left';

export interface Organization {
  id: string;
  name: string;
  template: OrgTemplate;
  country: string;
  currency: string;
  timezone: string;
  status: 'active' | 'suspended' | 'closed';
  created_at: string;
}

export interface Membership {
  id: string;
  organization_id: string;
  user_id: string | null;
  display_name: string;
  role: OrgRole;
  status: MemberStatus;
  slots: number;
  joined_at: string;
  organization: Organization;
}

export interface CreateOrganizationInput {
  name: string;
  template: OrgTemplate;
  country: string;
  currency: string;
  timezone: string;
}

export interface CreateInvitationInput {
  organizationId: string;
  role: Exclude<OrgRole, 'owner'>;
  days?: number;
  maxUses?: number;
}

export interface OrgAdapter {
  listMemberships(userId: string): Promise<Membership[]>;
  createOrganization(input: CreateOrganizationInput): Promise<string>;
  joinOrganization(token: string): Promise<string>;
  createInvitation(input: CreateInvitationInput): Promise<string>;
}

export const TEMPLATE_LABELS: Record<OrgTemplate, string> = {
  contribution_pool: 'Contributions pool',
  burial_society: 'Burial society',
  village_funeral: 'Community funeral',
};

export const ROLE_LABELS: Record<OrgRole, string> = {
  owner: 'Owner',
  chairperson: 'Chairperson',
  vice_chairperson: 'Vice-Chairperson',
  secretary: 'Secretary',
  vice_secretary: 'Vice-Secretary',
  treasurer: 'Treasurer',
  vice_treasurer: 'Vice-Treasurer',
  committee_member: 'Committee Member',
  verifier: 'Verifier',
  member: 'Member',
};
