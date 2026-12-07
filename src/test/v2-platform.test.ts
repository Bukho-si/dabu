import { describe, expect, it } from 'vitest';
import { canRevokeOperator, isUuid } from '@/v2/pages/platform/platform-utils';

describe('Dabu platform operator access', () => {
  it('blocks self-revocation and allows revoking a different operator', () => {
    const current = 'bcdbf043-0d0d-4795-be6e-18c0cd84533f';
    const other = '00000000-0000-4000-8000-000000000099';
    expect(canRevokeOperator(current, current)).toBe(false);
    expect(canRevokeOperator(current, other)).toBe(true);
    expect(canRevokeOperator(undefined, other)).toBe(false);
  });

  it('accepts only a full UUID for a direct operator grant', () => {
    expect(isUuid('00000000-0000-4000-8000-000000000099')).toBe(true);
    expect(isUuid(' 00000000-0000-4000-8000-000000000099 ')).toBe(true);
    expect(isUuid('operator@example.com')).toBe(false);
    expect(isUuid('00000000-0000-0000-0000-000000000099')).toBe(false);
    expect(isUuid('')).toBe(false);
  });
});
