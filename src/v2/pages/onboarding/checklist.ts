import type { OrgRole } from '@/v2/lib/types';
import type { OrganizationSetup } from '@/v2/lib/onboarding/types';
import { canOpenCycle } from '@/v2/pages/pool/pool-utils';
import { canAssignRoles, canManageLines } from '@/v2/pages/committee/committee-utils';
import { canManageFuneral } from '@/v2/pages/funeral/funeral-utils';

export type StepKey = 'invite' | 'committee' | 'lines' | 'cycle' | 'event';

export interface ChecklistStep {
  key: StepKey;
  label: string;
  description: string;
  done: boolean;
  /** Path segment under /app/:orgId, or '#invite-members'. */
  target: string;
  /** Whether this viewer may act on the step (others see it read-only). */
  canAct: boolean;
}

/** Every done/pending state comes from organization_setup — never client counts. */
export function buildChecklist(setup: OrganizationSetup, role: OrgRole): ChecklistStep[] {
  const canInvite = role === 'owner' || role === 'treasurer';
  const steps: ChecklistStep[] = [
    { key: 'invite', label: 'Invite members', description: 'Share a one-time join code or add members by name.', done: setup.member_count > 1, target: '#invite-members', canAct: canInvite },
    { key: 'committee', label: 'Set up your committee', description: 'Assign chairperson, secretary and treasurer.', done: setup.committee_assigned, target: 'members', canAct: canAssignRoles(role) },
  ];
  if (setup.template === 'burial_society') {
    steps.push({ key: 'lines', label: 'Create your lines', description: 'Add the village sections members belong to.', done: setup.line_count > 0, target: 'lines', canAct: canManageLines(role) });
  }
  if (setup.template === 'village_funeral') {
    steps.push({ key: 'event', label: 'Open a funeral event', description: 'Announce it and start collecting by line.', done: setup.event_count > 0, target: 'funeral', canAct: canManageFuneral(role) });
  } else {
    steps.push({ key: 'cycle', label: 'Open your first cycle', description: 'Set the contribution amount and due date.', done: setup.cycle_count > 0, target: 'cycles', canAct: canOpenCycle(role) });
  }
  return steps;
}
