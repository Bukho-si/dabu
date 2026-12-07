import { describe, expect, it } from 'vitest';
import { canOpenCycle, canVerifyPayments, parseAmountToMinor } from '@/v2/pages/pool/pool-utils';

describe('Dabu pool amount conversion', () => {
  it.each([
    ['50', 5000],
    ['50.25', 5025],
    ['0.01', 1],
    ['50,25', 5025],
    ['1 250.75', 125075],
  ])('converts %s to exact integer minor units', (input, expected) => {
    expect(parseAmountToMinor(input)).toBe(expected);
  });

  it.each(['', '0', '0.00', '-1', '1.234', 'abc', '.50', '1,2,3'])('rejects invalid or non-positive amount %s', (input) => {
    expect(parseAmountToMinor(input)).toBeNull();
  });
});

describe('Dabu pool role rules', () => {
  it('allows only owners and treasurers to open cycles', () => {
    expect(canOpenCycle('owner')).toBe(true);
    expect(canOpenCycle('treasurer')).toBe(true);
    expect(canOpenCycle('verifier')).toBe(false);
    expect(canOpenCycle('member')).toBe(false);
  });

  it('allows owners, treasurers, and verifiers to process payments', () => {
    expect(canVerifyPayments('owner')).toBe(true);
    expect(canVerifyPayments('treasurer')).toBe(true);
    expect(canVerifyPayments('verifier')).toBe(true);
    expect(canVerifyPayments('member')).toBe(false);
  });
});
