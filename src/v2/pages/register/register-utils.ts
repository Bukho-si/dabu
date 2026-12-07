import type { OrgRole } from '@/v2/lib/types';
import type { RegisterRow, RegisterStatus } from '@/v2/lib/register/types';

export const STATUS_MARK: Record<RegisterStatus, { mark: string; label: string }> = {
  paid: { mark: '✅', label: 'Paid' },
  default: { mark: '❌', label: 'Missed' },
  not_due: { mark: '—', label: 'Not due yet' },
  not_joined: { mark: '🅾️', label: 'Not joined yet' },
};

export function canManageRegister(role: OrgRole): boolean {
  return role === 'owner' || role === 'treasurer';
}

/** Pivot server rows into a member × cycle matrix. No money is summed here. */
export function buildMatrix(rows: RegisterRow[]) {
  const cycles = new Map<string, { id: string; sequence: number; due_on: string }>();
  const members = new Map<string, { id: string; name: string; phone: string | null; cells: Map<string, RegisterStatus> }>();
  for (const r of rows) {
    if (r.cycle_id && !cycles.has(r.cycle_id)) cycles.set(r.cycle_id, { id: r.cycle_id, sequence: r.cycle_sequence, due_on: r.due_on });
    let m = members.get(r.member_id);
    if (!m) { m = { id: r.member_id, name: r.display_name, phone: r.phone, cells: new Map() }; members.set(r.member_id, m); }
    if (r.cycle_id) m.cells.set(r.cycle_id, r.status);
  }
  return {
    cycles: [...cycles.values()].sort((a, b) => a.sequence - b.sequence),
    members: [...members.values()].sort((a, b) => a.name.localeCompare(b.name)),
  };
}
