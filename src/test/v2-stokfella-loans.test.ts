import { describe, expect, it } from 'vitest';
import { canManageGainMoney, isGainSideTemplate, parseInterestRateToBps, parseRepaymentSplit } from '@/v2/pages/stokfella/stokfella-utils';

describe('Dabu gain-side access', () => {
  it('allows only treasurers and vice-treasurers to move round and loan money', () => {
    expect(canManageGainMoney('treasurer')).toBe(true);
    expect(canManageGainMoney('vice_treasurer')).toBe(true);
    expect(canManageGainMoney('owner')).toBe(false);
    expect(canManageGainMoney('chairperson')).toBe(false);
    expect(canManageGainMoney('secretary')).toBe(false);
    expect(canManageGainMoney('member')).toBe(false);
  });

  it('keeps rounds and loans off burial and funeral groups', () => {
    expect(isGainSideTemplate('contribution_pool')).toBe(true);
    expect(isGainSideTemplate('burial_society')).toBe(false);
    expect(isGainSideTemplate('village_funeral')).toBe(false);
  });
});

describe('Dabu loan input conversion', () => {
  it.each([
    ['10', 1000],
    ['2.5', 250],
    ['0.01', 1],
    ['0', 0],
    ['2,50', 250],
  ])('converts %s percent to %i exact basis points', (input, expected) => {
    expect(parseInterestRateToBps(input)).toBe(expected);
  });

  it.each(['', '-1', '1.234', 'abc', '.5'])('rejects invalid interest rate %s', (input) => {
    expect(parseInterestRateToBps(input)).toBeNull();
  });

  it('builds an exact integer repayment total from principal and interest', () => {
    expect(parseRepaymentSplit('100.25', '10.05')).toEqual({ principalMinor: 10025, interestMinor: 1005, amountMinor: 11030 });
  });

  it('allows an interest-only or principal-only repayment but not a zero total', () => {
    expect(parseRepaymentSplit('0', '10')).toEqual({ principalMinor: 0, interestMinor: 1000, amountMinor: 1000 });
    expect(parseRepaymentSplit('100', '0.00')).toEqual({ principalMinor: 10000, interestMinor: 0, amountMinor: 10000 });
    expect(parseRepaymentSplit('0', '0.00')).toBeNull();
  });

  it('rejects more than two decimal places in either repayment portion', () => {
    expect(parseRepaymentSplit('1.001', '1')).toBeNull();
    expect(parseRepaymentSplit('1', '1.001')).toBeNull();
  });
});
