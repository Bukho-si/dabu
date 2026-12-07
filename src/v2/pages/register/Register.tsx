import { useMemo, useRef, useState, type FormEvent } from 'react';
import { HandCoins, Loader2, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ErrorBox } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import { useRegister } from '@/v2/lib/register/useRegister';
import type { PaymentMethod } from '@/v2/lib/pool/types';
import { PoolPageFrame } from '../pool/PoolPageFrame';
import { usePoolPage } from '../pool/usePoolPage';
import { PAYMENT_METHOD_LABELS, formatDate, parseAmountToMinor } from '../pool/pool-utils';
import { STATUS_MARK, buildMatrix, canManageRegister } from './register-utils';

export default function Register() {
  const page = usePoolPage();
  const { membership, ready } = page;
  const reg = useRegister(ready ? page.activeOrg?.id : undefined);
  const { cycles, members } = useMemo(() => buildMatrix(reg.rows), [reg.rows]);
  const canManage = membership ? canManageRegister(membership.role) : false;
  const [dialog, setDialog] = useState<null | 'add' | 'cash'>(null);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <PoolPageFrame page={page} title="Register" description="Every member down the side, every cycle across the top — like the WhatsApp sheet, but always up to date.">
      {canManage && (
        <div className="mb-4 grid grid-cols-2 gap-2">
          <Button className="h-12 rounded-xl" onClick={() => { setNotice(null); setDialog('add'); }}><UserPlus className="mr-2 h-4 w-4" />Add member</Button>
          <Button variant="outline" className="h-12 rounded-xl" disabled={members.length === 0} onClick={() => { setNotice(null); setDialog('cash'); }}><HandCoins className="mr-2 h-4 w-4" />Record cash</Button>
        </div>
      )}
      {notice && <p role="status" className="mb-4 rounded-xl bg-accent/20 p-3 text-sm font-medium">{notice}</p>}
      <p className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {Object.values(STATUS_MARK).map((s) => <span key={s.label}>{s.mark} {s.label}</span>)}
      </p>
      {reg.isLoading ? (
        <div aria-busy="true" className="space-y-2"><Skeleton className="h-10 rounded-xl" /><Skeleton className="h-10 rounded-xl" /><Skeleton className="h-10 rounded-xl" /></div>
      ) : reg.error ? (
        <ErrorBox message={friendlyError(reg.error.message)} onRetry={() => void page.retryPool()} />
      ) : members.length === 0 ? (
        <div className="rounded-2xl bg-card p-6 text-center shadow-sm">
          <p className="font-semibold">No members yet</p>
          <p className="mt-1 text-sm text-muted-foreground">{canManage ? 'Add members by name — they don’t need a phone or a login.' : 'Your treasurer hasn’t added members yet.'}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-card shadow-sm">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">Member payment status per cycle</caption>
            <thead>
              <tr className="border-b">
                <th scope="col" className="sticky left-0 z-10 bg-card p-3 text-left font-bold">Member</th>
                {cycles.map((c) => (
                  <th key={c.id} scope="col" className="min-w-14 p-2 text-center text-xs font-bold" title={`Due ${formatDate(c.due_on)}`}>#{c.sequence}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-b last:border-0">
                  <th scope="row" className="sticky left-0 z-10 max-w-40 truncate bg-card p-3 text-left font-medium">{m.name}</th>
                  {cycles.map((c) => {
                    const s = m.cells.get(c.id) ?? 'not_joined';
                    return <td key={c.id} className="p-2 text-center" aria-label={STATUS_MARK[s].label} title={STATUS_MARK[s].label}>{STATUS_MARK[s].mark}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {cycles.length === 0 && <p className="p-4 text-sm text-muted-foreground">No cycles yet — open one under Cycles to start marking payments.</p>}
        </div>
      )}
      {canManage && (
        <>
          <AddMemberDialog open={dialog === 'add'} onClose={() => setDialog(null)} onAdd={reg.addMember} onDone={(n) => { setDialog(null); setNotice(`${n} added to the register.`); }} />
          <RecordCashDialog open={dialog === 'cash'} onClose={() => setDialog(null)} members={members} currency={membership?.organization.currency ?? 'ZAR'} onRecord={reg.recordPayment} onDone={(r) => { setDialog(null); setNotice(`Cash recorded and verified. Receipt ${r}.`); }} />
        </>
      )}
    </PoolPageFrame>
  );
}

function useLock() {
  const [busy, setBusy] = useState(false);
  const last = useRef(0);
  const run = async (fn: () => Promise<void>) => {
    const now = Date.now();
    if (busy || now - last.current < 500) return;
    last.current = now;
    setBusy(true);
    try { await fn(); } finally { setBusy(false); }
  };
  return { busy, run };
}

function AddMemberDialog({ open, onClose, onAdd, onDone }: { open: boolean; onClose: () => void; onAdd: (a: { name: string; phone?: string }) => Promise<string>; onDone: (name: string) => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useLock();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (n.length < 2) { setError('Enter a name of at least 2 characters.'); return; }
    void run(async () => {
      setError(null);
      try { await onAdd({ name: n, phone: phone.trim() || undefined }); setName(''); setPhone(''); onDone(n); }
      catch (c) { setError(friendlyError((c as Error).message)); }
    });
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="rounded-2xl">
        <DialogHeader><DialogTitle>Add member</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><Label htmlFor="reg-name">Full name</Label><Input id="reg-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className="mt-1 h-12" autoFocus /></div>
          <div><Label htmlFor="reg-phone">Phone (optional)</Label><Input id="reg-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 h-12" /></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-12 w-full rounded-xl" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Add to register</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RecordCashDialog({ open, onClose, members, currency, onRecord, onDone }: {
  open: boolean; onClose: () => void; members: { id: string; name: string }[]; currency: string;
  onRecord: (a: { memberId: string; amountMinor: number; method?: PaymentMethod; reference?: string }) => Promise<{ receipt_no: string }>;
  onDone: (receipt: string) => void;
}) {
  const [memberId, setMemberId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [reference, setReference] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useLock();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!memberId) { setError('Choose a member.'); return; }
    const amountMinor = parseAmountToMinor(amount);
    if (!amountMinor) { setError('Enter an amount greater than zero, with no more than two decimal places.'); return; }
    void run(async () => {
      setError(null);
      try {
        const r = await onRecord({ memberId, amountMinor, method, reference: reference.trim() || undefined });
        setAmount(''); setReference(''); setMemberId(''); onDone(r.receipt_no);
      } catch (c) { setError(friendlyError((c as Error).message)); }
    });
  };
  const sel = 'mt-1 h-12 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="rounded-2xl">
        <DialogHeader><DialogTitle>Record cash</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><Label htmlFor="cash-member">Member</Label>
            <select id="cash-member" className={sel} value={memberId} onChange={(e) => setMemberId(e.target.value)}>
              <option value="">Choose a member…</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select></div>
          <div><Label htmlFor="cash-amount">Amount ({currency})</Label><Input id="cash-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="50.00" className="mt-1 h-12" /></div>
          <div><Label htmlFor="cash-method">Paid by</Label>
            <select id="cash-method" className={sel} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
              {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((k) => <option key={k} value={k}>{PAYMENT_METHOD_LABELS[k]}</option>)}
            </select></div>
          <div><Label htmlFor="cash-ref">Reference (optional)</Label><Input id="cash-ref" value={reference} onChange={(e) => setReference(e.target.value)} className="mt-1 h-12" /></div>
          <p className="text-xs text-muted-foreground">This is recorded as verified straight away and posted to the group’s books.</p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-12 w-full rounded-xl" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Record and verify</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
