import { describe, expect, it } from 'vitest';
import { buildMatrix, canManageRegister } from '@/v2/pages/register/register-utils';

describe('register', () => {
  it('only owners and treasurers may add members or record cash', () => {
    expect(canManageRegister('owner')).toBe(true);
    expect(canManageRegister('treasurer')).toBe(true);
    expect(canManageRegister('verifier')).toBe(false);
    expect(canManageRegister('member')).toBe(false);
  });
  it('pivots rows into members down, cycles across', () => {
    const base = { phone: null, joined_at: '', amount_due_minor: 5000 };
    const m = buildMatrix([
      { ...base, member_id: 'b', display_name: 'Zola', cycle_id: 'c2', cycle_sequence: 2, due_on: '2026-02-01', status: 'default' },
      { ...base, member_id: 'b', display_name: 'Zola', cycle_id: 'c1', cycle_sequence: 1, due_on: '2026-01-01', status: 'paid' },
      { ...base, member_id: 'a', display_name: 'Ayanda', cycle_id: 'c1', cycle_sequence: 1, due_on: '2026-01-01', status: 'not_joined' },
    ]);
    expect(m.cycles.map((c) => c.sequence)).toEqual([1, 2]);
    expect(m.members.map((x) => x.name)).toEqual(['Ayanda', 'Zola']);
    expect(m.members[1].cells.get('c2')).toBe('default');
  });
});
