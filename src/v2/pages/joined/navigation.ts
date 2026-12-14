import type { OrgTemplate } from '@/v2/lib/types';

export type JoinedTab = 'home' | 'activity' | 'more' | 'officers';
export const productName = (template: OrgTemplate) => ({ contribution_pool: 'Stokfella', burial_society: 'Burial Society', village_funeral: 'Community Contributions' })[template];
export function joinedPath(id: string, tab: JoinedTab): string {
  const base = `/app/${id}`;
  return tab === 'officers' ? `${base}/officers` : tab === 'home' ? base : `${base}?view=${tab}`;
}
export function joinedTab(path: string, search: string, committee: boolean): JoinedTab {
  const view = new URLSearchParams(search).get('view');
  if (view === 'activity' || view === 'more') return view;
  const leaf = path.split('/')[3];
  if (!leaf) return 'home';
  if (['contribute', 'statement'].includes(leaf)) return 'activity';
  if (['documents'].includes(leaf)) return 'more';
  return committee ? 'officers' : 'home';
}
/** Existing read contracts distinguish one-off collections from recurring dues. */
export function hasRecurringDues(template: OrgTemplate): boolean { return template !== 'village_funeral'; }
export function paymentPaused(template: OrgTemplate, frozen: boolean, weeksBehind: number): boolean {
  return hasRecurringDues(template) && frozen && weeksBehind === 0;
}
