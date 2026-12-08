import { describe, expect, it } from 'vitest';
import { backdateOrNull, todayISO } from '@/v2/pages/BackdateField';

describe('backdating', () => {
  it('today sends no date so the server records the current day', () => {
    expect(backdateOrNull('2026-12-09', '2026-12-09')).toBeNull();
  });
  it('an earlier date is sent as the business date', () => {
    expect(backdateOrNull('2026-03-03', '2026-12-09')).toBe('2026-03-03');
  });
  it('formats the local calendar day', () => {
    expect(todayISO(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
