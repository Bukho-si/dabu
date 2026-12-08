import { describe, expect, it } from 'vitest';
import { canAssignRoles, canManageLines, canManageMembership, canSetRegisterPrivacy, canSuspendMembers } from '@/v2/pages/committee/committee-utils';
import { canManageFuneral } from '@/v2/pages/funeral/funeral-utils';

describe('committee role gates', () => {
  it('allows membership officers to create lines and review members', () => {
    expect(canManageLines('secretary')).toBe(true);
    expect(canManageMembership('vice_chairperson')).toBe(true);
    expect(canManageMembership('treasurer')).toBe(false);
  });

  it('allows chairs to suspend members', () => {
    expect(canSuspendMembers('chairperson')).toBe(true);
    expect(canSuspendMembers('vice_chairperson')).toBe(true);
    expect(canSuspendMembers('secretary')).toBe(false);
  });

  it('allows only the owner to assign roles', () => {
    expect(canAssignRoles('owner')).toBe(true);
    expect(canAssignRoles('chairperson')).toBe(false);
  });

  it('allows only the owner or chairperson to change register privacy', () => {
    expect(canSetRegisterPrivacy('owner')).toBe(true);
    expect(canSetRegisterPrivacy('chairperson')).toBe(true);
    expect(canSetRegisterPrivacy('vice_chairperson')).toBe(false);
  });
});

describe('funeral money gate', () => {
  it('allows only treasurers and vice-treasurers to manage funeral money', () => {
    expect(canManageFuneral('treasurer')).toBe(true);
    expect(canManageFuneral('vice_treasurer')).toBe(true);
    expect(canManageFuneral('owner')).toBe(false);
    expect(canManageFuneral('secretary')).toBe(false);
  });
});
