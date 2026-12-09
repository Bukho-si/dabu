import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBox } from '@/v2/components/Shell';
import { useShell, useGroupsSummary } from '@/v2/lib/shell/useShell';
import type { PoolPageState } from '@/v2/pages/pool/usePoolPage';
import { productName } from './navigation';
import { ActivityFeed } from './ActivityFeed';
import { StatementSummary } from './StatementSummary';
import { CatchUp } from './CatchUp';

export function AccountActivity({ page, defaultTab = 'overview' }: { page: PoolPageState; defaultTab?: string }) {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const shell = useShell(page.ready ? page.membership?.organization_id : undefined);
  const summaries = useGroupsSummary();
  const m = page.membership;
  if (!m) return null;
  const org = m.organization;
  const base = `/app/${org.id}`;
  const tab = params.get('tab') ?? defaultTab;
  const summary = summaries.data?.find((s) => s.organization_id === org.id);
  const rows = shell.activity.filter((r) => (filter === 'all' || r.direction === filter) && `${r.kind} ${r.receipt_no ?? ''} ${r.activity_date}`.toLowerCase().includes(search.toLowerCase()));
  const setTab = (value: string) => { const next = new URLSearchParams(params); next.set('tab', value); setParams(next, { replace: true }); };
  return <>
    <p className="text-xs font-semibold text-muted-foreground">{productName(org.template)} · {org.name}</p><h1 className="mt-1 text-2xl font-extrabold">Activity</h1>
    <nav aria-label="Activity section" className="mt-5 flex border-b border-border">{['overview', 'transactions', 'statements'].map((t) => <Button key={t} variant="ghost" aria-pressed={tab === t} onClick={() => setTab(t)} className={`h-12 flex-1 rounded-none px-1 text-xs capitalize ${tab === t ? 'border-b-2 border-accent text-foreground' : 'text-muted-foreground'}`}>{t}</Button>)}</nav>
    <div className="mt-6">
      {tab === 'transactions' ? <>
        <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Search transactions" placeholder="Search reference or date" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" /></div>
        <div className="my-3 flex gap-2" aria-label="Transaction direction">{[{ id: 'all', label: 'All' }, { id: 'in', label: 'Money in' }, { id: 'out', label: 'Money out' }].map((f) => <Button key={f.id} size="sm" variant={filter === f.id ? 'secondary' : 'ghost'} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className="rounded-full text-xs">{f.label}</Button>)}</div>
        {shell.activityLoading ? <Skeleton className="h-40 rounded-2xl" /> : shell.errors.activity ? <ErrorBox message={shell.errors.activity.message} /> : <ActivityFeed rows={rows} currency={org.currency} page={page} />}
      </> : tab === 'statements' ? org.template === 'village_funeral' ? <section><h2 className="font-bold">Collection records</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Each collection keeps its own contributions and handover record.</p><Button asChild variant="outline" className="mt-4 h-12 w-full rounded-xl"><Link to={`${base}/register`}>Event contribution register<ArrowRight /></Link></Button><Button asChild variant="ghost" className="mt-2 h-12 w-full"><Link to={`${base}/funeral`}>Collections & handover<ArrowRight /></Link></Button></section> : page.pool.isLoading ? <Skeleton className="h-48 rounded-2xl" /> : page.pool.errors.statement ? <ErrorBox message={page.pool.errors.statement.message} onRetry={() => void page.retryPool()} /> : <StatementSummary statement={page.pool.statement} org={org} /> : <>
        {org.template !== 'village_funeral' && <CatchUp rows={shell.catchUp} loading={shell.catchUpLoading} error={shell.errors.catchUp} summary={summary} base={base} currency={org.currency} />}
        <h2 className="mb-1 mt-6 font-bold">Recent activity</h2>{shell.activityLoading ? <Skeleton className="h-40 rounded-2xl" /> : shell.errors.activity ? <ErrorBox message={shell.errors.activity.message} /> : <ActivityFeed rows={shell.activity.slice(0, 5)} currency={org.currency} page={page} />}
      </>}
    </div>
  </>;
}
