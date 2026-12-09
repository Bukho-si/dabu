import { describe, expect, it } from 'vitest';
import { joinedPath, joinedTab, hasRecurringDues, paymentPaused } from '@/v2/pages/joined/navigation';

describe('Joined group experience', () => {
  it('keeps Activity inside the selected group', () => {
    expect(joinedPath('group-a', 'activity')).toBe('/app/group-a?view=activity');
    expect(joinedPath('group-b', 'more')).toBe('/app/group-b?view=more');
  });
  it('keeps the officer workstation inside its selected group', () => {
    expect(joinedPath('group-a', 'officers')).toBe('/app/group-a/officers');
    expect(joinedTab('/app/group-a/register', '', true)).toBe('officers');
  });
  it('never selects the Officers tab for an ordinary member', () => {
    expect(joinedTab('/app/group-a/register', '', false)).toBe('home');
  });
  it('keeps existing statement links in Activity', () => {
    expect(joinedTab('/app/group-a/statement', '', true)).toBe('activity');
    expect(joinedTab('/app/group-a', '?view=more', false)).toBe('more');
  });
  it('once-off collections never have recurring dues or a catch-up payment pause', () => {
    expect(hasRecurringDues('village_funeral')).toBe(false);
    expect(paymentPaused('village_funeral', true, 0)).toBe(false);
  });
  it('a catch-up period pauses current recurring payments but permits catch-up', () => {
    expect(paymentPaused('burial_society', true, 0)).toBe(true);
    expect(paymentPaused('burial_society', true, 2)).toBe(false);
    expect(paymentPaused('contribution_pool', false, 0)).toBe(false);
  });
});
