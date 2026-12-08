import type { OrgRole } from '@/v2/lib/types';

export type RegisterPrivacy = 'safe' | 'full_transparency';
export type AssignableRole = Exclude<OrgRole, 'owner' | 'verifier'>;

export const ASSIGNABLE_ROLES: AssignableRole[] = [
  'chairperson',
  'vice_chairperson',
  'secretary',
  'vice_secretary',
  'treasurer',
  'vice_treasurer',
  'committee_member',
  'member',
];

export function isCommitteeRole(role: OrgRole): boolean {
  return role !== 'member' && role !== 'verifier';
}

export function canManageMembership(role: OrgRole): boolean {
  return ['owner', 'chairperson', 'vice_chairperson', 'secretary', 'vice_secretary'].includes(role);
}

export function canManageLines(role: OrgRole): boolean {
  return canManageMembership(role);
}

export function canSuspendMembers(role: OrgRole): boolean {
  return ['owner', 'chairperson', 'vice_chairperson'].includes(role);
}

export function canAssignRoles(role: OrgRole): boolean {
  return role === 'owner';
}

export function canSetRegisterPrivacy(role: OrgRole): boolean {
  return role === 'owner' || role === 'chairperson';
}
