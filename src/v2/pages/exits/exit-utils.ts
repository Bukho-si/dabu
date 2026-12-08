import type { OrgRole } from '@/v2/lib/types';

export type ExitReason = 'resigned' | 'deceased' | 'expelled';
export const EXIT_REASON_LABELS: Record<ExitReason, string> = { resigned: 'Resigned', deceased: 'Passed away', expelled: 'Expelled' };

/** Matches settle_member_exit: money officers or the owner. */
export function canSettleExit(role: OrgRole): boolean {
  return role === 'treasurer' || role === 'vice_treasurer' || role === 'owner';
}

/** The funeral toggle only applies to a death. */
export function funeralToggleAllowed(reason: ExitReason): boolean {
  return reason === 'deceased';
}
