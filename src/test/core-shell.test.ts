import { describe, expect, it } from 'vitest';
import { getCoreDashboardRoute, retiredModulePaths } from '@/lib/coreShell';

describe('Phase-one core shell', () => {
  it('retires petrol entry points', () => {
    expect(retiredModulePaths).toContain('/admin/petrol-loans');
    expect(retiredModulePaths).toContain('/admin/petrol-dashboard');
    expect(retiredModulePaths).toContain('/admin/petrol-loan-reports');
  });

  it('retires the legacy emergency entry points, not the core pages', () => {
    expect(retiredModulePaths).toContain('/emergencies');
    expect(retiredModulePaths).toContain('/admin/funeral-events');
    expect(retiredModulePaths).toContain('/admin/emergency-event/:eventId');
    expect(retiredModulePaths).not.toContain('/admin/personal-loans');
    expect(retiredModulePaths).not.toContain('/payments/submit');
  });

  it('sends retired-only administrators to member home without granting new access', () => {
    expect(getCoreDashboardRoute(['petrol_loan_admin'])).toBe('/dashboard');
    expect(getCoreDashboardRoute(['emergency_admin'])).toBe('/dashboard');
    expect(getCoreDashboardRoute(['funeral_admin'])).toBe('/dashboard');
    expect(getCoreDashboardRoute(['accident_admin'])).toBe('/dashboard');
  });

  it('preserves core administrator destinations with mixed legacy roles', () => {
    expect(getCoreDashboardRoute(['super_admin'])).toBe('/admin/dashboard');
    expect(getCoreDashboardRoute(['admin'])).toBe('/admin/dashboard');
    expect(getCoreDashboardRoute(['petrol_loan_admin', 'personal_loan_admin'])).toBe('/admin/personal-loan-dashboard');
    expect(getCoreDashboardRoute(['member'])).toBe('/dashboard');
  });
});