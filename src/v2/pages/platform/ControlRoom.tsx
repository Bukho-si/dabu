import { useRef, useState, type FormEvent } from 'react';
import { Archive, Building2, Check, CreditCard, Loader2, Pause, Play, Receipt, Search } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBox } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import { useOperator } from '@/v2/lib/operator/useOperator';
import type { TenantRow, Invoice } from '@/v2/lib/operator/types';
import { formatMoney, parseAmountToMinor } from '../pool/pool-utils';
import { formatPlatformDate } from './platform-utils';
import { operatorAccess } from './operator-access';
import { usePlatformPage } from './PlatformLayout';

type Action = { kind: 'suspend' | 'activate' | 'archive' | 'plan' | 'invoice'; tenant: TenantRow } | { kind: 'paid'; invoice: Invoice };
const titles = { suspend: 'Suspend society', activate: 'Activate society', archive: 'Archive society', plan: 'Assign plan', invoice: 'Record invoice', paid: 'Mark invoice paid' };
function Pick({ label, value, onChange, items, disabled = false }: { label: string; value: string; onChange: (value: string) => void; items: { value: string; label: string }[]; disabled?: boolean }) {
  return <Select value={value} onValueChange={onChange} disabled={disabled}><SelectTrigger aria-label={label} className="min-h-11"><SelectValue placeholder={label} /></SelectTrigger><SelectContent>{items.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent></Select>;
}

export default function ControlRoom({ billing = false }: { billing?: boolean }) {
  const data = useOperator();
  const platform = usePlatformPage();
  const { user } = useAuth();
  const access = operatorAccess(user?.id, platform.operators, !platform.errors.operators);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [society, setSociety] = useState('all');
  const [action, setAction] = useState<Action | null>(null);
  const [planId, setPlanId] = useState('');
  const [seats, setSeats] = useState('');
  const [date, setDate] = useState('');
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const lock = useRef(false);
  const lastSubmit = useRef(0);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['v2', 'operator'] });
  const prepare = (next: Action) => {
    setAction(next); setError(null); setNotice(null); setDate(''); setAmount(''); setReference('');
    if ('tenant' in next) {
      const subscription = data.subscriptions.find(item => item.organization_id === next.tenant.id);
      setPlanId(subscription?.plan_id ?? ''); setSeats(String(next.tenant.seat_count));
      if (next.kind === 'plan') setDate(subscription?.next_renewal_on ?? '');
    }
  };
  const close = () => { if (!lock.current) { setAction(null); setError(null); } };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!action || !access.canManage || lock.current || Date.now() - lastSubmit.current < 500) return;
    const minor = parseAmountToMinor(amount);
    if (action.kind === 'invoice' && minor === null) { setError('Enter an amount greater than zero, with up to two decimal places.'); return; }
    if (action.kind === 'plan' && (!planId || !/^\d+$/.test(seats) || !Number.isSafeInteger(Number(seats)))) { setError('Choose a plan and enter a whole seat count.'); return; }
    lock.current = true; lastSubmit.current = Date.now(); setBusy(true); setError(null);
    try {
      if (action.kind === 'paid') await data.markInvoicePaid(action.invoice.id);
      else if (action.kind === 'plan') await data.assignSubscription({ organizationId: action.tenant.id, planId, seatCount: Number(seats), nextRenewalOn: date || undefined });
      else if (action.kind === 'invoice' && minor !== null) await data.recordInvoice({ organizationId: action.tenant.id, amountMinor: minor, dueOn: date || undefined, reference: reference.trim() || undefined });
      else if (action.kind === 'suspend') await data.suspendOrganization(action.tenant.id);
      else if (action.kind === 'activate') await data.activateOrganization(action.tenant.id);
      else if (action.kind === 'archive') await data.archiveOrganization(action.tenant.id);
      await platform.refresh(); setNotice(`${titles[action.kind]} — saved.`); setAction(null);
    } catch (cause) { setError(friendlyError((cause as Error).message)); }
    finally { lock.current = false; setBusy(false); }
  };
  const tenants = data.tenants.filter(item => item.name.toLowerCase().includes(search.toLowerCase()) && (status === 'all' || item.status === status));
  const invoices = data.invoices.filter(item => (society === 'all' || item.organization_id === society) && (status === 'all' || item.status === status));
  const subscriptions = data.subscriptions.filter(item => society === 'all' || item.organization_id === society);
  const loadError = Object.values(data.errors).find(Boolean);

  return <section aria-labelledby="control-room-title">
    <div className="flex items-center gap-2">{billing ? <Receipt className="h-5 w-5 text-primary" /> : <Building2 className="h-5 w-5 text-primary" />}<h2 id="control-room-title" className="text-lg font-extrabold">{billing ? 'Dabu billing' : 'Society directory'}</h2></div>
    {access.role === 'support' && <p className="mt-2 text-sm text-muted-foreground">Support · Read-only access</p>}
    {notice && <p role="status" className="mt-4 rounded-xl border border-success/30 bg-success/5 p-4 text-sm">{notice}</p>}
    {loadError ? <div className="mt-4"><ErrorBox message={loadError.message} onRetry={() => void refresh()} /></div> : data.isLoading ? <div aria-busy="true" className="mt-5 space-y-3"><Skeleton className="h-12" /><Skeleton className="h-40" /><Skeleton className="h-40" /></div> : <>
      <div className="mt-5 flex flex-col gap-3">
        {billing ? <Pick label="Society" value={society} onChange={setSociety} items={[{ value: 'all', label: 'All societies' }, ...data.tenants.map(item => ({ value: item.id, label: item.name }))]} /> : <div className="relative"><Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" /><Input aria-label="Search societies" placeholder="Search societies" value={search} onChange={event => setSearch(event.target.value)} className="h-11 pl-10" /></div>}
        <Pick label="Filter status" value={status} onChange={setStatus} items={[{ value: 'all', label: 'All statuses' }, ...(billing ? ['pending', 'paid', 'void'] : ['active', 'suspended', 'closed']).map(value => ({ value, label: value === 'closed' ? 'Archived' : value[0].toUpperCase() + value.slice(1) }))]} />
      </div>
      {billing ? <>
        <h3 className="mt-6 font-bold">Plans <span className="text-xs font-normal text-muted-foreground">· Placeholder prices, not approved</span></h3>
        <ul className="mt-3 divide-y border-y">{data.plans.map(plan => <li key={plan.id} className="flex justify-between gap-3 py-3"><div><p className="font-semibold">{plan.name}</p><p className="text-xs text-muted-foreground">{plan.min_members}–{plan.max_members ?? 'unlimited'} members</p></div><p className="shrink-0 text-sm font-bold">{formatMoney(plan.price_minor, 'ZAR')}</p></li>)}</ul>
        <h3 className="mt-6 font-bold">Subscriptions</h3>
        {subscriptions.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No subscriptions recorded.</p> : <ul className="mt-3 space-y-3">{subscriptions.map(item => <li key={item.id} className="rounded-2xl bg-card p-4 shadow-sm"><p className="font-bold break-words">{item.organization_name}</p><p className="mt-1 text-sm">{item.plan_name ?? 'No plan'} · {item.seat_count} seats · {item.status}</p><p className="mt-1 text-xs text-muted-foreground">Renewal: {item.next_renewal_on ? formatPlatformDate(item.next_renewal_on) : 'Not set'}</p></li>)}</ul>}
        {access.canManage && <div className="mt-4 flex flex-wrap gap-2"><Button variant="outline" disabled={society === 'all'} onClick={() => { const tenant = data.tenants.find(item => item.id === society); if (tenant) prepare({ kind: 'plan', tenant }); }}><CreditCard className="mr-2 h-4 w-4" />Assign plan</Button><Button disabled={society === 'all'} onClick={() => { const tenant = data.tenants.find(item => item.id === society); if (tenant) prepare({ kind: 'invoice', tenant }); }}><Receipt className="mr-2 h-4 w-4" />Record invoice</Button></div>}
        <h3 className="mt-6 font-bold">Invoices</h3>
        {invoices.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No matching invoices.</p> : <ul className="mt-3 space-y-3">{invoices.map(item => <li key={item.id} className="rounded-2xl bg-card p-4 shadow-sm"><div className="flex justify-between gap-3"><p className="min-w-0 break-words font-bold">{item.organization_name}</p><p className="shrink-0 font-bold">{formatMoney(item.amount_minor, 'ZAR')}</p></div><p className="mt-2 break-words text-sm">{item.status} · {item.reference ?? 'No reference'}</p><p className="mt-1 text-xs text-muted-foreground">Due: {item.due_on ? formatPlatformDate(item.due_on) : 'Not set'} · Paid: {item.paid_on ? formatPlatformDate(item.paid_on) : '—'}</p>{access.canManage && item.status === 'pending' && <Button variant="outline" className="mt-3 min-h-11 w-full" onClick={() => prepare({ kind: 'paid', invoice: item })}><Check className="mr-2 h-4 w-4" />Mark paid</Button>}</li>)}</ul>}
      </> : tenants.length === 0 ? <p className="mt-6 text-sm text-muted-foreground">No matching societies.</p> : <ul className="mt-5 space-y-4">{tenants.map(tenant => <li key={tenant.id} className="rounded-2xl bg-card p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><h3 className="min-w-0 break-words font-bold">{tenant.name}</h3><span className="rounded-full bg-muted px-2 py-1 text-xs font-semibold">{tenant.status === 'closed' ? 'Archived' : tenant.status}</span></div><p className="mt-2 text-sm text-muted-foreground">{tenant.template.replace(/_/g, ' ')} · {tenant.country} · {tenant.seat_count} seats</p><p className="mt-2 text-sm">{tenant.plan_name ?? 'No plan assigned'}{tenant.subscription_status ? ` · ${tenant.subscription_status}` : ''}</p><p className="mt-1 text-xs text-muted-foreground">Last activity: {tenant.last_activity_at ? formatPlatformDate(tenant.last_activity_at) : '—'}</p>{access.canManage && <div className="mt-4 grid grid-cols-2 gap-2"><Button variant="outline" className="min-h-11" onClick={() => prepare({ kind: 'plan', tenant })}><CreditCard className="mr-2 h-4 w-4" />Plan</Button><Button variant="outline" className="min-h-11" onClick={() => prepare({ kind: 'invoice', tenant })}><Receipt className="mr-2 h-4 w-4" />Invoice</Button><Button variant="outline" className="min-h-11" onClick={() => prepare({ kind: tenant.status === 'active' ? 'suspend' : 'activate', tenant })}>{tenant.status === 'active' ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}{tenant.status === 'active' ? 'Suspend' : 'Activate'}</Button><Button variant="outline" className="min-h-11" disabled={tenant.status === 'closed'} onClick={() => prepare({ kind: 'archive', tenant })}><Archive className="mr-2 h-4 w-4" />Archive</Button></div>}</li>)}</ul>}
    </>}
    <Dialog open={Boolean(action)} onOpenChange={open => { if (!open) close(); }}><DialogContent className="max-h-[85dvh] overflow-y-auto rounded-2xl"><DialogHeader><DialogTitle>{action ? titles[action.kind] : ''}</DialogTitle><DialogDescription>{action && 'tenant' in action ? action.tenant.name : action?.kind === 'paid' ? action.invoice.organization_name : ''}{action?.kind === 'suspend' ? ' — Money and membership-officer actions stop; history remains readable.' : action?.kind === 'archive' ? ' — The society is retained, not deleted.' : action?.kind === 'paid' ? ' — Confirm payment has reached Dabu’s account.' : ' — Dabu billing stays separate from society funds.'}</DialogDescription></DialogHeader><form onSubmit={submit} className="space-y-4">
      {action?.kind === 'plan' && <><Label>Plan</Label><Pick label="Plan" value={planId} onChange={setPlanId} disabled={busy} items={data.plans.map(plan => ({ value: plan.id, label: `${plan.name} · ${formatMoney(plan.price_minor, 'ZAR')} (placeholder)` }))} /><div><Label htmlFor="subscription-seats">Seat snapshot</Label><Input id="subscription-seats" type="number" min="0" step="1" required value={seats} disabled={busy} onChange={event => setSeats(event.target.value)} /></div><div><Label htmlFor="billing-date">Next renewal (optional)</Label><Input id="billing-date" type="date" value={date} disabled={busy} onChange={event => setDate(event.target.value)} /></div></>}
      {action?.kind === 'invoice' && <><div><Label htmlFor="invoice-amount">Invoice amount (ZAR)</Label><Input id="invoice-amount" inputMode="decimal" required value={amount} disabled={busy} onChange={event => setAmount(event.target.value)} /></div><div><Label htmlFor="billing-date">Due date (optional)</Label><Input id="billing-date" type="date" value={date} disabled={busy} onChange={event => setDate(event.target.value)} /></div><div><Label htmlFor="invoice-reference">Reference (optional)</Label><Input id="invoice-reference" value={reference} disabled={busy} onChange={event => setReference(event.target.value)} /></div></>}
      {action?.kind === 'paid' && <p className="font-bold">{formatMoney(action.invoice.amount_minor, 'ZAR')} · {action.invoice.reference ?? 'No reference'}</p>}
      {error && <ErrorBox message={error} />}<DialogFooter className="gap-2"><Button type="button" variant="outline" disabled={busy} onClick={close}>Cancel</Button><Button type="submit" variant={action?.kind === 'archive' || action?.kind === 'suspend' ? 'destructive' : 'default'} disabled={busy || !access.canManage}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Confirm</Button></DialogFooter>
    </form></DialogContent></Dialog>
  </section>;
}