import { describe, expect, it } from 'vitest';
import { buildMatrix, canAddRegisterMember, canRecordRegisterCash } from '@/v2/pages/register/register-utils';

describe('register role rules', () => {
  it('allows membership officers to add members', () => {
    expect(canAddRegisterMember('secretary')).toBe(true);
    expect(canAddRegisterMember('vice_secretary')).toBe(true);
    expect(canAddRegisterMember('chairperson')).toBe(true);
    expect(canAddRegisterMember('treasurer')).toBe(false);
    expect(canAddRegisterMember('member')).toBe(false);
  });

  it('allows only treasurers and vice-treasurers to record cash', () => {
    expect(canRecordRegisterCash('treasurer')).toBe(true);
    expect(canRecordRegisterCash('vice_treasurer')).toBe(true);
    expect(canRecordRegisterCash('owner')).toBe(false);
    expect(canRecordRegisterCash('secretary')).toBe(false);
    expect(canRecordRegisterCash('verifier')).toBe(false);
  });
});

describe('line-grouped register', () => {
  it('keeps a saved member visible before any cycle exists, without fabricated statuses', () => {
    const matrix = buildMatrix([{ member_id: 'a', display_name: 'Ayanda', phone: null, joined_at: '2026-12-08', line_id: 'l1', line_name: 'Nkwalini', cycle_id: null, cycle_sequence: null, due_on: null, amount_due_minor: null, status: null }]);
    expect(matrix.members.map((member) => member.id)).toEqual(['a']);
    expect(matrix.lineGroups[0].members[0].name).toBe('Ayanda');
    expect(matrix.cycles).toEqual([]);
    expect(matrix.members[0].cells.size).toBe(0);
  });

  it('does not invent members when the authorised result is empty', () => {
    const matrix = buildMatrix([]);
    expect(matrix.members).toEqual([]);
    expect(matrix.lineGroups).toEqual([]);
    expect(matrix.cycles).toEqual([]);
  });

  it('pivots rows into members down, cycles across, grouped by line', () => {
    const base = { phone: null, joined_at: '', amount_due_minor: 5000 };
    const matrix = buildMatrix([
      { ...base, member_id: 'b', display_name: 'Zola', line_id: 'l2', line_name: 'Sipepa', cycle_id: 'c2', cycle_sequence: 2, due_on: '2026-02-01', status: 'default' },
      { ...base, member_id: 'b', display_name: 'Zola', line_id: 'l2', line_name: 'Sipepa', cycle_id: 'c1', cycle_sequence: 1, due_on: '2026-01-01', status: 'paid' },
      { ...base, member_id: 'a', display_name: 'Ayanda', line_id: 'l1', line_name: 'Nkwalini', cycle_id: 'c1', cycle_sequence: 1, due_on: '2026-01-01', status: 'not_joined' },
    ]);
    expect(matrix.cycles.map((cycle) => cycle.sequence)).toEqual([1, 2]);
    expect(matrix.lineGroups.map((group) => group.name)).toEqual(['Nkwalini', 'Sipepa']);
    expect(matrix.lineGroups[0].members.map((member) => member.name)).toEqual(['Ayanda']);
    expect(matrix.members[1].cells.get('c2')).toBe('default');
  });

  it('keeps members without a line in Unassigned', () => {
    const matrix = buildMatrix([{ member_id: 'a', display_name: 'Ayanda', phone: null, joined_at: '', line_id: null, line_name: null, cycle_id: 'c1', cycle_sequence: 1, due_on: '2026-01-01', amount_due_minor: 5000, status: 'paid' }]);
    expect(matrix.lineGroups[0].name).toBe('Unassigned');
  });
});
