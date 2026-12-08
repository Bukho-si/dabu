import type { OrgRole } from '@/v2/lib/types';
import type { RegisterRow, RegisterStatus } from '@/v2/lib/register/types';

export const STATUS_MARK: Record<RegisterStatus, { mark: string; label: string }> = {
  paid: { mark: '✅', label: 'Paid' },
  default: { mark: '❌', label: 'Missed' },
  not_due: { mark: '—', label: 'Not due yet' },
  not_joined: { mark: '🅾️', label: 'Not joined yet' },
};

export function canAddRegisterMember(role: OrgRole): boolean {
  return ['owner', 'chairperson', 'vice_chairperson', 'secretary', 'vice_secretary'].includes(role);
}

export function canRecordRegisterCash(role: OrgRole): boolean {
  return role === 'treasurer' || role === 'vice_treasurer';
}

/** Accept member-only rows from the pending RPC contract without inventing cycles or statuses. */
type MatrixRow = Omit<RegisterRow, 'cycle_id' | 'cycle_sequence' | 'due_on' | 'status'> & {
  cycle_id: string | null;
  cycle_sequence: number | null;
  due_on: string | null;
  status: RegisterStatus | null;
};

/** Pivot server rows into line-grouped member × cycle matrices. No money is summed here. */
export function buildMatrix(rows: MatrixRow[]) {
  const cycles = new Map<string, { id: string; sequence: number; due_on: string }>();
  const members = new Map<string, { id: string; name: string; phone: string | null; lineId: string | null; lineName: string; cells: Map<string, RegisterStatus> }>();
  for (const row of rows) {
    if (row.cycle_id && row.cycle_sequence !== null && row.due_on !== null && !cycles.has(row.cycle_id)) cycles.set(row.cycle_id, { id: row.cycle_id, sequence: row.cycle_sequence, due_on: row.due_on });
    let member = members.get(row.member_id);
    if (!member) {
      member = { id: row.member_id, name: row.display_name, phone: row.phone, lineId: row.line_id, lineName: row.line_name || 'Unassigned', cells: new Map() };
      members.set(row.member_id, member);
    }
    if (row.cycle_id && row.status !== null) member.cells.set(row.cycle_id, row.status);
  }
  const sortedMembers = [...members.values()].sort((a, b) => a.name.localeCompare(b.name));
  const lineGroups = new Map<string, { id: string | null; name: string; members: typeof sortedMembers }>();
  for (const member of sortedMembers) {
    const key = member.lineId ?? 'unassigned';
    let group = lineGroups.get(key);
    if (!group) { group = { id: member.lineId, name: member.lineName, members: [] }; lineGroups.set(key, group); }
    group.members.push(member);
  }
  return {
    cycles: [...cycles.values()].sort((a, b) => a.sequence - b.sequence),
    members: sortedMembers,
    lineGroups: [...lineGroups.values()].sort((a, b) => a.name === 'Unassigned' ? 1 : b.name === 'Unassigned' ? -1 : a.name.localeCompare(b.name)),
  };
}
