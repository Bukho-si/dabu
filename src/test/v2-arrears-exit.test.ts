import { describe, expect, it } from 'vitest';
import { buildArrearsWhatsApp, groupArrearsByLine } from '@/v2/pages/reports/arrears-utils';
import { canSettleExit, funeralToggleAllowed } from '@/v2/pages/exits/exit-utils';

const row = (name: string, line: string | null, minor: number, seq: string[]) => ({
  member_id: name, full_name: name, line_id: line, line_name: line, slots: 1,
  missed_cycles_count: seq.length, unpaid_cycle_sequences: seq, total_arrears_minor: minor,
});

describe('defaults register', () => {
  it('groups members by line', () => {
    const g = groupArrearsByLine([row('A', 'Sipepa', 5000, ['3']), row('B', 'Nkwalini', 100, ['1']), row('C', 'Sipepa', 2500, ['4'])]);
    expect(g.map((x) => x.name)).toEqual(['Sipepa', 'Nkwalini']);
    expect(g[0].rows).toHaveLength(2);
  });
  it('lists each missed cycle in the WhatsApp text', () => {
    const t = buildArrearsWhatsApp('Masikhalisane', [row('Irene', 'Sipepa', 10000, ['3', '4'])], 'ZAR');
    expect(t).toContain('*Sipepa*');
    expect(t).toContain('Irene ❌ cycles #3, #4');
  });
  it('says everyone is up to date when there are no defaults', () => {
    expect(buildArrearsWhatsApp('X', [], 'ZAR')).toContain('Everyone is up to date');
  });
});

describe('member exit', () => {
  it('only treasurer, vice-treasurer and owner can settle an exit', () => {
    expect(canSettleExit('treasurer')).toBe(true);
    expect(canSettleExit('vice_treasurer')).toBe(true);
    expect(canSettleExit('owner')).toBe(true);
    expect(canSettleExit('chairperson')).toBe(false);
    expect(canSettleExit('secretary')).toBe(false);
  });
  it('the funeral toggle is only for a death', () => {
    expect(funeralToggleAllowed('deceased')).toBe(true);
    expect(funeralToggleAllowed('resigned')).toBe(false);
  });
});
