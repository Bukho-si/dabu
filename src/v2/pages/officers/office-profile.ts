import type { OrgTemplate } from '@/v2/lib/types';

/**
 * One profile per product, so every office screen speaks that product's words.
 * Copy and screen choice only — no figures live here. Every number on the
 * screen comes from a server RPC.
 *
 * Terms stay inside their product:
 *  - Stokfella / contribution pool: slots, savings, payouts, rounds, loans, repayments.
 *  - Burial society: subs, cover, claims, missed subs.
 *  - Community contributions (once-off emergency): collections, handover, events.
 */

export type OfficeMetricKey = 'collected' | 'arrears' | 'verify' | 'events';

export type OfficeTileKey =
  | 'verify'
  | 'arrears'
  | 'events'
  | 'register'
  | 'members'
  | 'lines'
  | 'contribute'
  | 'cycles'
  | 'stokfella'
  | 'loans'
  | 'documents';

export type OfficeBookKey = 'trial' | 'cash' | 'loans' | 'arrears' | 'audit';

export interface OfficeProfile {
  /** The product's own name, shown in the office header. */
  product: string;
  /** Which server figures the header shows, in order. */
  metrics: OfficeMetricKey[];
  metricLabels: Record<OfficeMetricKey, string>;
  /** Tiles under "Action queues". */
  queues: OfficeTileKey[];
  /** Tiles under the "run" heading. */
  run: OfficeTileKey[];
  /** Heading above the run tiles — each product calls its own work something different. */
  runHeading: string;
  /** Product-specific tile names; anything absent keeps its default name. */
  tileLabels: Partial<Record<OfficeTileKey, string>>;
  /** Report tiles under the Books tab, as [label, detail]. */
  books: Array<{ id: OfficeBookKey; label: string; detail: string }>;
  statementNote: string;
  statementBalanceLabel: string;
  /** Catch-up freeze only makes sense where subs recur. */
  showFreeze: boolean;
}

const POOL: OfficeProfile = {
  product: 'Stokfella',
  metrics: ['collected', 'arrears', 'verify', 'events'],
  metricLabels: {
    collected: 'Collected this cycle',
    arrears: 'Total arrears',
    verify: 'Slips to verify',
    events: 'Open collections',
  },
  queues: ['verify', 'arrears', 'events'],
  run: ['register', 'members', 'lines', 'contribute', 'cycles', 'stokfella', 'loans', 'documents'],
  runHeading: 'Run the stokfella',
  tileLabels: {
    events: 'Collections & handover',
    arrears: 'Missed payments',
    contribute: 'Record a contribution',
  },
  books: [
    { id: 'trial', label: 'Trial balance', detail: 'Every account, debits and credits' },
    { id: 'cash', label: 'Cash book', detail: 'Money in and out of cash and bank' },
    { id: 'loans', label: 'Loan book', detail: 'Loans outstanding, principal and interest' },
    { id: 'arrears', label: 'Defaults register', detail: 'Missed cycles by line' },
    { id: 'audit', label: 'Audit trail', detail: 'Who did what, and when' },
  ],
  statementNote:
    'Every member’s savings, what came in and what was paid out — worked out by the server from the ledger. Read-only.',
  statementBalanceLabel: 'Savings',
  showFreeze: true,
};

const BURIAL: OfficeProfile = {
  product: 'Burial society',
  metrics: ['collected', 'arrears', 'verify', 'events'],
  metricLabels: {
    collected: 'Subs collected this cycle',
    arrears: 'Missed subs',
    verify: 'Slips to verify',
    events: 'Open claims',
  },
  queues: ['verify', 'arrears', 'events'],
  run: ['register', 'members', 'lines', 'contribute', 'cycles', 'documents'],
  runHeading: 'Run the society',
  tileLabels: {
    events: 'Claims & cover',
    arrears: 'Missed subs',
    contribute: 'Record subs paid',
    cycles: 'Subs cycles',
  },
  books: [
    { id: 'trial', label: 'Trial balance', detail: 'Every account, debits and credits' },
    { id: 'cash', label: 'Cash book', detail: 'Money in and out of cash and bank' },
    { id: 'arrears', label: 'Missed subs register', detail: 'Who is behind, by line' },
    { id: 'audit', label: 'Audit trail', detail: 'Who did what, and when' },
  ],
  statementNote:
    'Every member’s subs paid in and what the society paid out — worked out by the server from the ledger. Read-only.',
  statementBalanceLabel: 'Balance held',
  showFreeze: true,
};

const FUNERAL: OfficeProfile = {
  product: 'Community contributions',
  metrics: ['verify', 'events'],
  metricLabels: {
    collected: 'Collected this cycle',
    arrears: 'Total arrears',
    verify: 'Slips to verify',
    events: 'Open collections',
  },
  queues: ['verify', 'events'],
  run: ['register', 'members', 'lines', 'documents'],
  runHeading: 'Run the collection',
  tileLabels: {
    events: 'Collections & handover',
  },
  books: [
    { id: 'trial', label: 'Trial balance', detail: 'Every account, debits and credits' },
    { id: 'cash', label: 'Cash book', detail: 'Money in and out of cash and bank' },
    { id: 'audit', label: 'Audit trail', detail: 'Who did what, and when' },
  ],
  statementNote:
    'What each member contributed and what was handed over — worked out by the server. Read-only.',
  statementBalanceLabel: 'Balance held',
  showFreeze: false,
};

export const officeProfile = (template: OrgTemplate): OfficeProfile => {
  if (template === 'burial_society') return BURIAL;
  if (template === 'village_funeral') return FUNERAL;
  return POOL;
};
