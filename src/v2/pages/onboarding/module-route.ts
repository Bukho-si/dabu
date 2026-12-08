/** Resolve a catalog route without treating a client-supplied group id as authorization. */
export function resolveModuleRoute(route: string | undefined, activeOrgId: string | null): string | null {
  if (!route) return null;
  if (!route.includes(':orgId')) return route;
  return activeOrgId ? route.replace(':orgId', encodeURIComponent(activeOrgId)) : '/app';
}
