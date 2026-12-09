import { Link } from 'react-router-dom';
import { CheckCircle2, LockKeyhole, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBox } from '@/v2/components/Shell';
import type { CatchUpRow, GroupSummary } from '@/v2/lib/shell/types';
import { formatDate, formatMoney } from '@/v2/pages/pool/pool-utils';

export function CatchUp({ rows, loading, error, summary, base, currency }: { rows: CatchUpRow[]; loading: boolean; error: Error | null; summary?: GroupSummary; base: string; currency: string }) {
  const ordered = [...rows].sort((a, b) => a.due_on.localeCompare(b.due_on) || a.cycle_sequence - b.cycle_sequence);
  return <section aria-labelledby="catchup-title" className="mt-6">
    <div className="flex items-center justify-between"><h2 id="catchup-title" className="font-bold">My catch-up</h2>{summary?.catch_up_freeze && <span className="flex items-center gap-1 text-xs text-warning"><LockKeyhole className="h-4 w-4" />Catch-up period</span>}</div>
    {loading ? <Skeleton className="mt-4 h-32 rounded-2xl" /> : error ? <div className="mt-3"><ErrorBox message={error.message} /></div> : !ordered.length ? <p className="mt-4 flex items-center gap-2 border-y border-border py-5 text-sm text-muted-foreground"><CheckCircle2 className="h-5 w-5 text-success" />No missed contributions.</p> : <>
      <ol className="mt-4 divide-y divide-border border-y border-border">{ordered.map((row, index) => <li key={`${row.cycle_sequence}-${row.due_on}`} className="flex items-center gap-3 py-4"><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold ${index === 0 ? 'bg-warning/15 text-warning' : 'bg-muted text-muted-foreground'}`}>{index + 1}</span><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Cycle {row.cycle_sequence}</p><p className="mt-1 text-xs text-muted-foreground">Due {formatDate(row.due_on)}{index === 0 ? ' · Oldest first' : ''}</p></div><span className="text-sm font-bold">{formatMoney(row.outstanding_minor, currency)}</span></li>)}</ol>
      <Button asChild className="mt-4 h-12 w-full rounded-xl"><Link to={`${base}/contribute`}>Submit catch-up contribution<ArrowRight /></Link></Button>
    </>}
  </section>;
}
