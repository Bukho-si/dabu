import type { OrgTemplate } from '@/v2/lib/types';

export interface OrganizationSetup {
  template: OrgTemplate;
  member_count: number;
  line_count: number;
  committee_assigned: boolean;
  cycle_count: number;
  event_count: number;
  register_privacy: 'safe' | 'full_transparency';
}

export interface Line {
  id: string;
  name: string;
  member_count: number;
}

export interface OnboardingAdapter {
  setup(organizationId: string): Promise<OrganizationSetup>;
  listLines(organizationId: string): Promise<Line[]>;
  createLine(organizationId: string, name: string): Promise<string>;
  assignLine(organizationId: string, memberId: string, lineId: string): Promise<void>;
}
