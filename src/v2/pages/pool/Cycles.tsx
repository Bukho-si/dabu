import { useRef, useState, type FormEvent } from 'react';
import { CalendarPlus, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBox } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import { PoolPageFrame } from './PoolPageFrame';
import { usePoolPage } from './usePoolPage';
import { canOpenCycle, formatDate, formatMoney, inputDate, parseAmountToMinor } from './pool-utils';

export default function Cycles() {
  const page = usePoolPage();
  const { pool, membership } = page;
  const [showForm, setShowForm] = useState(false);
  const [startsOn, setStartsOn] = useState(() => inputDate(new Date()));
  const [dueOn, setDueOn] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    return inputDate(date);
  });
  const [endsOn, setEndsOn] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const lastSubmit = useRef(0);
  const currency = membership?.organization.currency ?? 'ZAR';
  const canOpen = membership ? canOpenCycle(membership.role) : false;

  const openCycle = async (event: FormEvent) => {
    event.preventDefault();
    const now = Date.now();
    if (busy || now - lastSubmit.current < 500 || !membership || !canOpen) return;
    lastSubmit.current = now;
    const amountMinor = parseAmountToMinor(amount);
    if (!amountMinor) {
      setError('Enter an amount greater than zero, with no more than two decimal places.');
      return;
    }
    if (dueOn < startsOn) {
      setError('The due date must be on or after the start date.');
      return;
    }
    if (endsOn && endsOn < startsOn) {
      setError('The closing date must be on or after the start date.');
      return;
    }

    setBusy(true);
    setError(null);
    setSuccess(false);
    try {
      await pool.openCycle({
        organizationId: membership.organization_id,
        startsOn,
        dueOn,
        amountMinor,
        endsOn: endsOn || null,
      });
      setAmount('');
      setShowForm(false);
      setSuccess(true);
    } catch (cause) {
      setError(friendlyError((cause as Error).message));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PoolPageFrame page={page} title="Contribution cycles" description="See each cycle’s amount and due date. Opening a cycle creates an obligation for every active member.">
      {pool.isLoading ? (
        <div className="space-y-3" aria-busy="true"><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /></div>
      ) : pool.errors.cycles ? (
        <ErrorBox message={pool.errors.cycles.message} onRetry={() => void page.retryPool()} />
      ) : (
        <>
          {canOpen && !showForm && (
            <Button className="h-12 w-full rounded-xl" onClick={() => { setShowForm(true); setSuccess(false); setError(null); }}>
              <CalendarPlus className="mr-2 h-4 w-4" /> Open next cycle
            </Button>
          )}
          {canOpen && showForm && (
            <form onSubmit={openCycle} className="rounded-2xl bg-card p-5 shadow-sm">
              <h2 className="font-bold">Open next cycle</h2>
              <p className="mt-1 text-sm text-muted-foreground">The next sequence number is assigned by the group’s records.</p>
              <div className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="cycle-amount">Amount per member ({currency})</Label>
                  <Input id="cycle-amount" inputMode="decimal" autoComplete="off" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="e.g. 50.00" required className="h-12 rounded-xl" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5"><Label htmlFor="cycle-start">Starts</Label><Input id="cycle-start" type="date" value={startsOn} onChange={(event) => setStartsOn(event.target.value)} required className="h-12 rounded-xl" /></div>
                  <div className="space-y-1.5"><Label htmlFor="cycle-due">Due</Label><Input id="cycle-due" type="date" min={startsOn} value={dueOn} onChange={(event) => setDueOn(event.target.value)} required className="h-12 rounded-xl" /></div>
                </div>
                <div className="space-y-1.5"><Label htmlFor="cycle-end">Closing date <span className="font-normal text-muted-foreground">(optional)</span></Label><Input id="cycle-end" type="date" min={startsOn} value={endsOn} onChange={(event) => setEndsOn(event.target.value)} className="h-12 rounded-xl" /></div>
              </div>
              {error && <div className="mt-4"><ErrorBox message={error} /></div>}
              <div className="mt-5 grid grid-cols-2 gap-3">
                <Button type="button" variant="outline" className="h-12 rounded-xl" disabled={busy} onClick={() => setShowForm(false)}>Cancel</Button>
                <Button type="submit" className="h-12 rounded-xl" disabled={busy || !parseAmountToMinor(amount)}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Open cycle</Button>
              </div>
            </form>
          )}
          {success && <div role="status" className="mt-4 flex gap-3 rounded-2xl border border-success/30 bg-success/5 p-4 text-sm"><CheckCircle2 className="h-5 w-5 shrink-0 text-success" /><p><span className="font-semibold">Next cycle opened.</span><span className="mt-0.5 block text-muted-foreground">Obligations were created for active members.</span></p></div>}

          <section className="mt-6" aria-labelledby="cycle-list-title">
            <h2 id="cycle-list-title" className="text-sm font-bold uppercase tracking-wider text-muted-foreground">All cycles</h2>
            {pool.cycles.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed p-6 text-center"><p className="font-semibold">No cycles yet</p><p className="mt-1 text-sm text-muted-foreground">{canOpen ? 'Open the first cycle when your group is ready to contribute.' : 'A treasurer or vice-treasurer will open the first cycle.'}</p></div>
            ) : (
              <ul className="mt-3 space-y-3">
                {pool.cycles.map((cycle) => (
                  <li key={cycle.id} className="rounded-2xl bg-card p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div><p className="text-xs font-semibold text-muted-foreground">Cycle {cycle.sequence}</p><p className="mt-1 text-xl font-extrabold">{formatMoney(cycle.amount_minor, currency)}</p></div>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${cycle.status === 'open' ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}`}>{cycle.status === 'open' ? 'Open' : 'Closed'}</span>
                    </div>
                    <dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-muted-foreground">Starts</dt><dd className="mt-0.5 font-semibold">{formatDate(cycle.starts_on)}</dd></div><div><dt className="text-muted-foreground">Due</dt><dd className="mt-0.5 font-semibold">{formatDate(cycle.due_on)}</dd></div></dl>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </PoolPageFrame>
  );
}
