import type { Line, OnboardingAdapter, OrganizationSetup } from './types';

let lines: Line[] = [
  { id: '00000000-0000-0000-0000-000000000501', name: 'Nkwalini Line', member_count: 120 },
  { id: '00000000-0000-0000-0000-000000000502', name: 'Sipepa Line', member_count: 110 },
  { id: '00000000-0000-0000-0000-000000000503', name: 'Mkhethwa Line', member_count: 90 },
];

export const onboardingMockAdapter: OnboardingAdapter = {
  async setup(): Promise<OrganizationSetup> {
    return {
      template: 'burial_society',
      member_count: 320,
      line_count: lines.length,
      committee_assigned: true,
      cycle_count: 1,
      event_count: 1,
      register_privacy: 'safe',
    };
  },

  async listLines(): Promise<Line[]> {
    return lines.map((l) => ({ ...l }));
  },

  async createLine(_organizationId: string, name: string): Promise<string> {
    const id = crypto.randomUUID();
    lines.push({ id, name, member_count: 0 });
    return id;
  },

  async assignLine(_organizationId: string, _memberId: string, lineId: string): Promise<void> {
    const line = lines.find((l) => l.id === lineId);
    if (line) line.member_count += 1;
  },
};
