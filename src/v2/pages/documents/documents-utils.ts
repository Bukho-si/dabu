import type { OrgRole } from '@/v2/lib/types';
import type { DocumentKind, GroupDocument } from '@/v2/lib/documents/types';

export const KIND_LABELS: Record<DocumentKind, string> = {
  constitution: 'Constitution',
  rules: 'Village rules',
  notice: 'Notice',
};
export const KINDS: DocumentKind[] = ['constitution', 'rules', 'notice'];

/** Mirrors private.is_member_officer on the server. */
export function canEditDocuments(role: OrgRole): boolean {
  return ['owner', 'chairperson', 'vice_chairperson', 'secretary', 'vice_secretary'].includes(role);
}

/** Mirrors set_group_rules: owner and chairperson only. */
export function canEditRules(role: OrgRole): boolean {
  return role === 'owner' || role === 'chairperson';
}

export function activeByKind(docs: GroupDocument[]): Partial<Record<DocumentKind, GroupDocument>> {
  const out: Partial<Record<DocumentKind, GroupDocument>> = {};
  for (const d of docs) if (d.status === 'active') out[d.kind] = d;
  return out;
}
