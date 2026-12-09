import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ErrorBox } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import { useFuneral } from '@/v2/lib/funeral/useFuneral';
import { useRegister } from '@/v2/lib/register/useRegister';
import { buildMatrix, canAddRegisterMember } from './register-utils';
import { useEventRegister } from '@/v2/lib/shell/useShell';
import type { EventRegisterRow } from '@/v2/lib/shell/types';
import { PoolPageFrame } from '../pool/PoolPageFrame';
import type { usePoolPage } from '../pool/usePoolPage';
import { formatDate, formatMoney } from '../pool/pool-utils';

/** Once-off group register: one row per person for the chosen collection, no cycles. */
export function EventRegister({ page }: { page: ReturnType<typeof usePoolPage> }) {
  const orgId = page.ready ? page.activeOrg?.id : undefined;
  const currency = page.membership?.organization.currency ?? 'ZAR';
  const funeral = useFuneral(orgId);
  const [params, setParams] = useSearchParams();
  const chosen = params.get('event');
  const eventId = chosen ?? funeral.activeEvent?.id ?? funeral.events[0]?.id;
  const reg = useEventRegister(orgId, eventId);
  const roster = useRegister(!funeral.isLoading && !funeral.errors.events && funeral.events.length === 0 ? orgId : undefined);
  const [search, setSearch] = useState('');
  const groups = useMemo(() => groupByLine((reg.data ?? []).filter((r) => `${r.display_name} ${r.line_name}`.toLowerCase().includes(search.toLowerCase()))), [reg.data, search]);
  const rosterGroups = buildMatrix(roster.rows).lineGroups;

  return (
    <PoolPageFrame page={page} title="Register" description="Everyone in the village, line by line, with what each person has contributed to this collection.">
      {funeral.errors.events ? <ErrorBox message={funeral.errors.events.message} /> : funeral.isLoading ? (
        <Skeleton className="h-12 rounded-xl" />
      ) : funeral.events.length === 0 ? (
        <>
          <p className="mb-4 border-l-4 border-info bg-info/5 p-4 text-sm">No collection is open. Your permanent member register stays here.</p>
          {roster.isLoading ? <Skeleton className="h-32 rounded-2xl" /> : roster.error ? <ErrorBox message={roster.error.message} /> : rosterGroups.length === 0 ? <p className="py-6 text-sm text-muted-foreground">No members visible on the register yet.</p> : rosterGroups.map((g) => <section key={g.name} className="mb-5"><h2 className="mb-2 text-sm font-bold">{g.name}</h2><ul className="divide-y divide-border">{g.members.map((m) => <li key={m.id} className="py-3 text-sm font-medium">{m.name}</li>)}</ul></section>)}
          {orgId && <Button asChild variant="outline" className="mt-3 h-12 w-full rounded-xl"><Link to={`/app/${orgId}/funeral`}>Go to collections</Link></Button>}
        </>
      ) : (
        <>
          <label htmlFor="event-pick" className="text-sm font-semibold">Collection</label>
          <select id="event-pick" value={eventId ?? ''} onChange={(e) => setParams({ event: e.target.value }, { replace: true })} className="mb-4 mt-1 h-12 w-full rounded-xl border border-input bg-background px-3 text-sm">
            {funeral.events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}{ev.status === 'collecting' ? ' · collecting' : ' · closed'}</option>)}
          </select>
          <Input aria-label="Search event register" placeholder="Search member or line" value={search} onChange={(e) => setSearch(e.target.value)} className="mb-4" />
          <p className="mb-3 flex gap-4 text-xs text-muted-foreground"><span>✅ Contributed</span><span>⏳ Not yet</span></p>
          {reg.isLoading ? (
            <div aria-busy="true" className="space-y-2"><Skeleton className="h-10 rounded-xl" /><Skeleton className="h-10 rounded-xl" /></div>
          ) : reg.error ? (
            <ErrorBox message={friendlyError((reg.error as Error).message)} onRetry={() => void reg.refetch()} />
          ) : groups.length === 0 ? (
            <p className="rounded-2xl bg-card p-6 text-center text-sm text-muted-foreground shadow-sm">No people on the register yet.</p>
          ) : groups.map((g) => (
            <section key={g.name} className="mb-4">
              <h2 className="mb-2 text-sm font-bold">{g.name}<span className="ml-2 font-normal text-muted-foreground">{g.rows.length} shown</span></h2>
              <ul className="divide-y rounded-2xl bg-card shadow-sm">
                {g.rows.map((r) => {
                  const paid = r.amount_minor > 0;
                  return (
                    <li key={r.member_id} className="flex items-center gap-3 p-3 text-sm">
                      <span aria-label={paid ? 'Contributed' : 'Not yet'}>{paid ? '✅' : '⏳'}</span>
                      <span className="min-w-0 flex-1 truncate font-medium">{r.display_name}</span>
                      <span className="text-right">
                        <span className="block font-semibold">{paid ? formatMoney(r.amount_minor, currency) : '—'}</span>
                        {r.last_paid_at && <span className="block text-xs text-muted-foreground">{formatDate(r.last_paid_at)}</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </>
      )}
      {orgId && page.membership && canAddRegisterMember(page.membership.role) && <Button asChild variant="ghost" className="mt-4 h-12 w-full"><Link to={`/app/${orgId}/members`}>Manage members & register</Link></Button>}
    </PoolPageFrame>
  );
}

function groupByLine(rows: EventRegisterRow[]) {
  const map = new Map<string, EventRegisterRow[]>();
  for (const r of rows) {
    const k = r.line_name || 'No line yet';
    map.set(k, [...(map.get(k) ?? []), r]);
  }
  return [...map.entries()].map(([name, rows]) => ({ name, rows }));
}
