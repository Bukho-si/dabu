import { describe, expect, it } from 'vitest';
import { MODULES } from '@/v2/lib/modules';
import { resolveModuleRoute } from '@/v2/pages/onboarding/module-route';

describe('welcome module routes', () => {
  it('resolves a live group module to the active group', () => {
    expect(resolveModuleRoute('/app/:orgId/funeral', 'd239460e-7dd6-48da-9846-2f72b7d7409a'))
      .toBe('/app/d239460e-7dd6-48da-9846-2f72b7d7409a/funeral');
  });

  it('sends visitors without an active group to the signed-in group switcher', () => {
    expect(resolveModuleRoute('/app/:orgId/funeral', null)).toBe('/app');
  });

  it('keeps non-group routes unchanged and route-less modules unlinked', () => {
    expect(resolveModuleRoute('/platform', null)).toBe('/platform');
    expect(resolveModuleRoute(undefined, 'group-id')).toBeNull();
  });

  it('has no clickable route on any coming-soon module', () => {
    const comingSoon = MODULES.filter((module) => module.status === 'coming_soon');
    expect(comingSoon).toHaveLength(4);
    expect(comingSoon.every((module) => resolveModuleRoute(module.route, 'group-id') === null)).toBe(true);
  });
});
