import { describe, expect, it } from 'vitest';
import { buildChecklist } from '@/v2/pages/onboarding/checklist';
import { activeByKind, canEditDocuments, canEditRules } from '@/v2/pages/documents/documents-utils';

const base = { member_count: 1, line_count: 0, committee_assigned: false, cycle_count: 0, event_count: 0, register_privacy: 'safe' as const };

describe('onboarding checklist', () => {
  it('pool: invite, committee, open cycle', () => {
    expect(buildChecklist({ ...base, template: 'contribution_pool' }, 'owner').map((s) => s.key)).toEqual(['invite', 'committee', 'cycle']);
  });
  it('burial: sets lines then opens a cycle', () => {
    expect(buildChecklist({ ...base, template: 'burial_society' }, 'owner').map((s) => s.key)).toEqual(['invite', 'committee', 'lines', 'cycle']);
  });
  it('funeral: opens an event, no cycle', () => {
    expect(buildChecklist({ ...base, template: 'village_funeral' }, 'owner').map((s) => s.key)).toEqual(['invite', 'committee', 'event']);
  });
  it('done states come from server counts', () => {
    const s = buildChecklist({ ...base, template: 'burial_society', member_count: 5, committee_assigned: true, line_count: 3, cycle_count: 1 }, 'owner');
    expect(s.every((x) => x.done)).toBe(true);
  });
  it('only treasurers can act on opening a cycle or event', () => {
    const owner = buildChecklist({ ...base, template: 'village_funeral' }, 'owner');
    expect(owner.find((s) => s.key === 'event')?.canAct).toBe(false);
    const t = buildChecklist({ ...base, template: 'contribution_pool' }, 'treasurer');
    expect(t.find((s) => s.key === 'cycle')?.canAct).toBe(true);
  });
});

describe('documents permissions', () => {
  it('officers edit documents, treasurer and members do not', () => {
    expect(canEditDocuments('secretary')).toBe(true);
    expect(canEditDocuments('treasurer')).toBe(false);
    expect(canEditDocuments('member')).toBe(false);
  });
  it('only owner and chairperson change rules', () => {
    expect(canEditRules('chairperson')).toBe(true);
    expect(canEditRules('secretary')).toBe(false);
  });
  it('picks the active version per kind', () => {
    const d = (id: string, status: 'active' | 'archived') => ({ id, kind: 'constitution' as const, title: '', version: 1, status, content: '', updated_at: '' });
    expect(activeByKind([d('a', 'archived'), d('b', 'active')]).constitution?.id).toBe('b');
  });
});
