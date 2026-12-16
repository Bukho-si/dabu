import { describe, expect, it } from 'vitest';
import { officeProfile } from '@/v2/pages/officers/office-profile';

const pool = officeProfile('contribution_pool');
const burial = officeProfile('burial_society');
const funeral = officeProfile('village_funeral');

const allTiles = (p: typeof pool) => [...p.queues, ...p.run];
const allCopy = (p: typeof pool) =>
  [
    p.product,
    p.runHeading,
    p.statementNote,
    p.statementBalanceLabel,
    ...Object.values(p.metricLabels),
    ...Object.values(p.tileLabels),
    ...p.books.flatMap((b) => [b.label, b.detail]),
  ]
    .join(' ')
    .toLowerCase();

describe('society office speaks each product’s own words', () => {
  it.each(['contribution_pool', 'burial_society', 'village_funeral'] as const)(
    'keeps the permanent register available for %s',
    (template) => {
      expect(officeProfile(template).run).toContain('register');
    },
  );

  it('keeps recurring cycles and village lines reachable from the society office', () => {
    expect(pool.run).toContain('cycles');
    expect(pool.run).toContain('lines');
    expect(burial.run).toContain('cycles');
    expect(burial.run).toContain('lines');
    expect(funeral.run).toContain('lines');
    expect(funeral.run).not.toContain('cycles');
  });

  it('keeps loans and rounds out of the burial society', () => {
    expect(allTiles(burial)).not.toContain('loans');
    expect(allTiles(burial)).not.toContain('stokfella');
    expect(burial.books.map((b) => b.id)).not.toContain('loans');
    expect(allCopy(burial)).not.toContain('loan');
    expect(allCopy(burial)).not.toContain('repay');
  });

  it('calls a burial society’s missed subs and claims by their own names', () => {
    expect(burial.tileLabels.arrears).toBe('Missed subs');
    expect(burial.tileLabels.events).toBe('Claims & cover');
    expect(burial.metricLabels.arrears).toBe('Missed subs');
    expect(burial.metricLabels.events).toBe('Open claims');
  });

  it('treats community contributions as a once-off emergency, not a subs group', () => {
    expect(funeral.metrics).not.toContain('arrears');
    expect(funeral.metrics).toEqual(['verify', 'events']);
    expect(allTiles(funeral)).toContain('register');
    expect(allTiles(funeral)).not.toContain('contribute');
    expect(funeral.books.map((b) => b.id)).not.toContain('arrears');
    expect(funeral.books.map((b) => b.id)).not.toContain('loans');
    expect(funeral.showFreeze).toBe(false);
    expect(allCopy(funeral)).not.toContain('sub');
    expect(allCopy(funeral)).not.toContain('loan');
  });

  it('leaves slots and loan words to the stokfella only', () => {
    expect(allCopy(pool)).not.toContain('slot');
    expect(allCopy(burial)).not.toContain('slot');
    expect(allCopy(funeral)).not.toContain('slot');
    expect(allTiles(pool)).toContain('loans');
    expect(allTiles(pool)).toContain('stokfella');
    expect(pool.books.map((b) => b.id)).toContain('loans');
  });

  it('shows the stokfella and burial society the catch-up freeze, since subs recur there', () => {
    expect(pool.showFreeze).toBe(true);
    expect(burial.showFreeze).toBe(true);
  });
});
