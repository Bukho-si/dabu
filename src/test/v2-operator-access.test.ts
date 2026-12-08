import { describe, expect, it } from 'vitest';
import { operatorAccess, canSetRole } from '@/v2/pages/platform/operator-access';
import type { PlatformOperator } from '@/v2/lib/platform/types';

const owner: PlatformOperator = { user_id: 'a', display_name: 'A', operator_role: 'owner', granted_at: '2026-12-08' };
const operator: PlatformOperator = { ...owner, user_id: 'b', operator_role: 'operator' };
const support: PlatformOperator = { ...owner, user_id: 'c', operator_role: 'support' };
describe('operator presentation gates', () => {
  it('support cannot manage lifecycle or billing', () => expect(operatorAccess('c', [owner, support], true).canManage).toBe(false));
  it('operator can manage lifecycle and billing but not roles', () => {
    const access = operatorAccess('b', [owner, operator], true);
    expect(access.canManage).toBe(true);
    expect(canSetRole(access, support, 'operator')).toBe(false);
  });
  it('owner can change roles', () => expect(canSetRole(operatorAccess('a', [owner, support], true), support, 'operator')).toBe(true));
  it('any existing operator may appoint the first owner', () => expect(canSetRole(operatorAccess('c', [support], true), support, 'owner')).toBe(true));
  it('bootstrap cannot assign other roles', () => expect(canSetRole(operatorAccess('b', [operator, support], true), support, 'operator')).toBe(false));
  it('sole owner cannot be demoted', () => expect(canSetRole(operatorAccess('a', [owner], true), owner, 'support')).toBe(false));
  it('one of two owners may be demoted', () => expect(canSetRole(operatorAccess('a', [owner, { ...operator, operator_role: 'owner' }], true), owner, 'operator')).toBe(true));
  it('unknown or loading access fails closed', () => {
    expect(operatorAccess('a', [owner], false).canManage).toBe(false);
    expect(operatorAccess('unknown', [owner], true).canBootstrap).toBe(false);
  });
});