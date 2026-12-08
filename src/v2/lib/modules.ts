export type ModuleScope = 'personal' | 'group' | 'partner';
export type ModuleStatus = 'live' | 'coming_soon';

export interface ModuleCard {
  id: string;
  title: string;
  description: string;
  scope: ModuleScope;
  status: ModuleStatus;
  /** Route the card opens. Group routes use `:orgId` and resolve to the active group. */
  route?: string;
  /** Lucide icon name — map to the component in the launcher, not in this file. */
  icon: string;
}

// One source of truth for the welcome screen and the in-app launcher.
// `scope` decides which zone a card appears in; `status` decides the badge.
export const MODULES: ModuleCard[] = [
  {
    id: 'community_funeral',
    title: 'Community Funeral Contributions',
    description: 'Open a collection when a death occurs; every line contributes and it is handed over.',
    scope: 'group',
    status: 'live',
    route: '/app/:orgId/funeral',
    icon: 'Flower2',
  },
  {
    id: 'burial_society',
    title: 'Burial society',
    description: 'Standing dues, beneficiaries, and a recorded benefit on death.',
    scope: 'group',
    status: 'live',
    route: '/app/:orgId',
    icon: 'Shield',
  },
  {
    id: 'funeral_parlour',
    title: 'Funeral Parlour',
    description: 'A licensed parlour as a partner, with scoped access to the events it serves.',
    scope: 'partner',
    status: 'coming_soon',
    icon: 'Building2',
  },
  {
    id: 'stokfella',
    title: 'Stokfella',
    description: 'Round contributions where members receive in rotation.',
    scope: 'group',
    status: 'live',
    route: '/app/:orgId/stokfella',
    icon: 'RefreshCcw',
  },
  {
    id: 'dabu_pos',
    title: 'Dabu POS',
    description: 'Sales and invoicing for a small business.',
    scope: 'personal',
    status: 'coming_soon',
    icon: 'Store',
  },
  {
    id: 'earnings',
    title: 'Earnings Tracker',
    description: 'Log a day’s income and expenses as a driver, waiter, or salon worker.',
    scope: 'personal',
    status: 'coming_soon',
    icon: 'Wallet',
  },
  {
    id: 'dabu_groceries',
    title: 'Dabu Groceries',
    description: 'Grocery groups buy from the platform.',
    scope: 'group',
    status: 'coming_soon',
    icon: 'ShoppingBasket',
  },
];

export const liveModules = MODULES.filter((m) => m.status === 'live');
export const comingSoonModules = MODULES.filter((m) => m.status === 'coming_soon');
export const modulesByScope = (scope: ModuleScope) => MODULES.filter((m) => m.scope === scope);
