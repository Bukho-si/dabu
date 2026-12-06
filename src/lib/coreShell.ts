/** Presentation-only retirement of legacy modules; database roles and records stay intact. */
export const retiredModulePaths = [
  '/emergencies',
  '/admin/emergency-dashboard', '/admin/accident-dashboard', '/admin/funeral-dashboard',
  '/admin/petrol-dashboard', '/admin/petrol-loans', '/admin/petrol-loan-reports',
  '/admin/events', '/admin/accident-events', '/admin/funeral-events',
  '/admin/loss-of-member-events', '/admin/loss-of-beneficiary-events',
  '/admin/emergency-payments', '/admin/accident-payments', '/admin/funeral-payments',
  '/admin/loss-of-member-payments', '/admin/loss-of-beneficiary-payments',
  '/admin/emergency-reports', '/admin/accident-reports', '/admin/funeral-reports',
  '/admin/loss-of-member-reports', '/admin/loss-of-beneficiary-reports',
  '/admin/emergency-event/:eventId',
] as const;

export function getCoreDashboardRoute(roles: readonly string[]): string {
  if (roles.includes('super_admin') || roles.includes('admin')) return '/admin/dashboard';
  if (roles.includes('personal_loan_admin')) return '/admin/personal-loan-dashboard';
  return '/dashboard';
}