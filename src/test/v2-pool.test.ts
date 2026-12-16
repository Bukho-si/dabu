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

  it('accepts the exact bank-slip amount without requiring a slot multiple', () => {
    expect(parseAmountToMinor('700')).toBe(70000);
    expect(parseAmountToMinor('725.50')).toBe(72550);
  });

  it.each(['', '0', '0.00', '-1', '1.234', 'abc', '.50', '1,2,3'])('rejects invalid or non-positive amount %s', (input) => {
    expect(parseAmountToMinor(input)).toBeNull();
  });
});

describe('Dabu pool role rules', () => {
  it('allows only treasurers and vice-treasurers to open cycles', () => {
    expect(canOpenCycle('treasurer')).toBe(true);
    expect(canOpenCycle('vice_treasurer')).toBe(true);
    expect(canOpenCycle('owner')).toBe(false);
    expect(canOpenCycle('verifier')).toBe(false);
    expect(canOpenCycle('member')).toBe(false);
  });

  it('allows only treasurers and vice-treasurers to process payments', () => {
    expect(canVerifyPayments('treasurer')).toBe(true);
    expect(canVerifyPayments('vice_treasurer')).toBe(true);
    expect(canVerifyPayments('owner')).toBe(false);
    expect(canVerifyPayments('verifier')).toBe(false);
    expect(canVerifyPayments('member')).toBe(false);
  });
});
