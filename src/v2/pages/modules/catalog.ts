import type { OrgTemplate } from '@/v2/lib/types';

export type ModuleKey = 'once_off' | 'village_register' | 'tracker' | 'pos' | 'burial' | 'stokfella' | 'groceries' | 'parlours';
export type ModuleKind = 'group' | 'personal' | 'partner';

export interface ServiceModule {
  key: ModuleKey;
  title: string;
  who: string;
  how: string[];
  price: string;
  icon: string;
  kind: ModuleKind;
  /** Group template backing this module; absent for screen-only modules not live yet. */
  template?: OrgTemplate;
  live: boolean;
  startLabel: string;
}

// Screen catalog only: copy and routing for the Hello Paisa service cards. No prices are charged here.
export const SERVICE_MODULES: ServiceModule[] = [
  { key: 'once_off', title: 'Once-off emergency', who: 'A single funeral, accident (RAF) or family emergency', how: ['Open a collection', 'Everyone chips in once', 'One handover, then the group closes'], price: 'Free', icon: 'Flower2', kind: 'group', template: 'village_funeral', live: true, startLabel: 'Start an emergency collection' },
  { key: 'village_register', title: 'Village & friends register', who: 'A permanent village, clan or friends roster', how: ['Keep the register before anything happens', 'Each new emergency is collected from the roster', 'See who paid and who missed, event by event'], price: 'Free', icon: 'Users', kind: 'group', template: 'village_funeral', live: true, startLabel: 'Start a village register' },
  { key: 'burial', title: 'Burial society', who: 'Formal societies with regular subs', how: ['Members pay subs every cycle', 'Cover status and waiting period tracked', 'Claims paid as the funeral benefit'], price: 'Paid by the committee', icon: 'Shield', kind: 'group', template: 'burial_society', live: true, startLabel: 'Start a burial society' },
  { key: 'stokfella', title: 'Stokfella', who: 'Savings clubs, grocery and meat rounds', how: ['Members save per slot', 'Rounds pay out from savings', 'Members can borrow and repay'], price: 'Paid by the committee', icon: 'Wallet', kind: 'group', template: 'contribution_pool', live: true, startLabel: 'Start a stokfella' },
  { key: 'tracker', title: 'Daily income tracker', who: 'Drivers, waiters, salons, traders and gig workers', how: ['Log what you earn each day', 'Log fuel, stock and other costs', 'See your week at a glance'], price: 'Free', icon: 'LineChart', kind: 'personal', live: false, startLabel: 'Start my logbook' },
  { key: 'pos', title: 'Dabu POS & invoicing', who: 'Car washes, mechanics, salons and spazas', how: ['Make an invoice in seconds', 'Send it on WhatsApp', 'Keep every receipt in one place'], price: 'Prepaid invoice bundles', icon: 'Receipt', kind: 'personal', live: false, startLabel: 'Activate my POS' },
  { key: 'groceries', title: 'Groceries supplier hub', who: 'Stokfella grocery and meat rounds', how: ['Choose bulk hampers from suppliers', 'Committee orders for the round', 'Paid from the group’s savings'], price: 'For stokfella groups', icon: 'ShoppingBasket', kind: 'partner', live: false, startLabel: 'Browse suppliers' },
  { key: 'parlours', title: 'Funeral parlour network', who: 'Undertakers and funeral parlours', how: ['Register your parlour', 'Societies choose you for claims', 'Handover paid straight to you'], price: 'Partner network', icon: 'Building2', kind: 'partner', live: false, startLabel: 'Register my parlour' },
];

export function findModule(key: string | undefined): ServiceModule | undefined {
  return SERVICE_MODULES.find((m) => m.key === key);
}
