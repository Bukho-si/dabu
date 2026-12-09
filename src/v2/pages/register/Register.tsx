import { useMemo, useRef, useState, type FormEvent } from 'react';
import { BadgeCheck, HandCoins, Loader2, UserMinus, UserPlus } from 'lucide-react';
import { useDocuments } from '@/v2/lib/documents/useDocuments';
import { BackdateField, todayISO, backdateOrNull } from '../BackdateField';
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
import { PAYMENT_METHOD_LABELS, formatDate, formatMoney, parseAmountToMinor } from '../pool/pool-utils';
import { ExitDialog } from '../exits/ExitDialog';
import { canSettleExit } from '../exits/exit-utils';
import { EventRegister } from './EventRegister';
import { STATUS_MARK, buildMatrix, canAddRegisterMember, canRecordRegisterCash } from './register-utils';

export default function Register() {
  const page = usePoolPage();
  if (page.membership?.organization.template === 'village_funeral') return <EventRegister page={page} />;
  return <CycleRegister page={page} />;
}

function CycleRegister({ page }: { page: ReturnType<typeof usePoolPage> }) {
  const { membership, ready } = page;
  const reg = useRegister(ready ? page.activeOrg?.id : undefined);
  const { cycles, members, lineGroups } = useMemo(() => buildMatrix(reg.rows), [reg.rows]);
  const canAdd = membership ? canAddRegisterMember(membership.role) : false;
  const canRecord = membership ? canRecordRegisterCash(membership.role) : false;
  const [dialog, setDialog] = useState<null | 'add' | 'cash' | 'exit' | 'fee'>(null);
  const docs = useDocuments(ready ? page.activeOrg?.id : undefined);
  const feeOn = Boolean(docs.rules?.joining_fee_enabled);
  const canExit = membership ? canSettleExit(membership.role) : false;
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <PoolPageFrame page={page} title="Register" description="The WhatsApp sheet, grouped by village line and updated from verified records instead of hand-edited messages.">
      {(canAdd || canRecord) && (
        <div className={`mb-4 grid gap-2 ${canAdd && canRecord ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {canAdd && <Button className="h-12 rounded-xl" onClick={() => { setNotice(null); setDialog('add'); }}><UserPlus className="mr-2 h-4 w-4" />Add member</Button>}
          {canRecord && <Button variant="outline" className="h-12 rounded-xl" disabled={reg.isLoading || Boolean(reg.error) || members.length === 0} onClick={() => { setNotice(null); setDialog('cash'); }}><HandCoins className="mr-2 h-4 w-4" />Record cash</Button>}
        </div>
      )}
      {canRecord && feeOn && <Button variant="outline" className="mb-4 h-11 w-full rounded-xl" disabled={reg.isLoading || Boolean(reg.error) || members.length === 0} onClick={() => { setNotice(null); setDialog('fee'); }}><BadgeCheck className="mr-2 h-4 w-4" />Record joining fee</Button>}
      {canExit && <Button variant="ghost" className="mb-4 h-11 w-full rounded-xl text-destructive" disabled={reg.isLoading || Boolean(reg.error) || members.length === 0} onClick={() => { setNotice(null); setDialog('exit'); }}><UserMinus className="mr-2 h-4 w-4" />End a membership</Button>}
      {notice && <p role="status" className="mb-4 rounded-xl bg-accent/20 p-3 text-sm font-medium">{notice}</p>}
      <p className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {Object.values(STATUS_MARK).map((status) => <span key={status.label}>{status.mark} {status.label}</span>)}
      </p>
      {reg.isLoading ? (
        <div aria-busy="true" className="space-y-2"><Skeleton className="h-10 rounded-xl" /><Skeleton className="h-10 rounded-xl" /><Skeleton className="h-10 rounded-xl" /></div>
      ) : reg.error ? (
        <ErrorBox message={friendlyError(reg.error.message)} onRetry={() => window.location.reload()} />
      ) : members.length === 0 ? (
        <div className="rounded-2xl bg-card p-6 text-center shadow-sm">
          <p className="font-semibold">No register rows yet</p>
          <p className="mt-1 text-sm text-muted-foreground">{canAdd ? 'Add members and open a cycle to start marking payments.' : 'Your register row will appear after your committee adds you and opens a cycle.'}</p>
        </div>
      ) : (
        <>
          {lineGroups.map((group) => <RegisterTable key={group.id ?? 'unassigned'} lineName={group.name} cycles={cycles} members={group.members} />)}
          {cycles.length === 0 && <p className="mt-3 rounded-2xl bg-card p-4 text-sm text-muted-foreground shadow-sm">No cycles yet — a treasurer or vice-treasurer can open one under Cycles.</p>}
          <p className="mt-4 text-xs leading-5 text-muted-foreground">Safe view limits ordinary members to their own row. Full transparency lets members see every row returned by the society’s privacy setting.</p>
        </>
      )}
      {canAdd && <AddMemberDialog open={dialog === 'add'} onClose={() => setDialog(null)} onAdd={reg.addMember} onDone={(name) => { setDialog(null); setNotice(`${name} added to the register.`); }} />}
      {canRecord && <RecordCashDialog open={dialog === 'cash'} onClose={() => setDialog(null)} members={members} currency={membership?.organization.currency ?? 'ZAR'} onRecord={reg.recordPayment} onDone={(receipt) => { setDialog(null); setNotice(`Cash recorded and verified. Receipt ${receipt}.`); }} />}
      {canRecord && feeOn && <JoiningFeeDialog open={dialog === 'fee'} onClose={() => setDialog(null)} members={members} amountLabel={formatMoney(docs.rules?.joining_fee_minor ?? 0, membership?.organization.currency ?? 'ZAR')} onRecord={reg.recordJoiningFee} onDone={(name, receipt) => { setDialog(null); setNotice(`Joining fee recorded for ${name}. Receipt ${receipt}.`); }} />}
      {canExit && <ExitDialog open={dialog === 'exit'} members={members} onClose={() => setDialog(null)} onSettle={reg.settleMemberExit} onDone={(name, r) => { setDialog(null); setNotice(`${name} archived. Paid out ${formatMoney(r.payout_minor, membership?.organization.currency ?? 'ZAR')} · receipt ${r.receipt_no}.`); }} />}
    </PoolPageFrame>
  );
}

function RegisterTable({ lineName, cycles, members }: { lineName: string; cycles: ReturnType<typeof buildMatrix>['cycles']; members: ReturnType<typeof buildMatrix>['members'] }) {
  return (
    <section className="mb-4" aria-labelledby={`line-${lineName.replace(/\s/g, '-')}`}>
      <h2 id={`line-${lineName.replace(/\s/g, '-')}`} className="mb-2 text-sm font-bold">{lineName}<span className="ml-2 font-normal text-muted-foreground">{members.length} shown</span></h2>
      <div className="overflow-x-auto rounded-2xl bg-card shadow-sm">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{lineName} member payment status per cycle</caption>
          <thead><tr className="border-b"><th scope="col" className="sticky left-0 z-10 bg-card p-3 text-left font-bold">Member</th>{cycles.map((cycle) => <th key={cycle.id} scope="col" className="min-w-14 p-2 text-center text-xs font-bold" title={`Due ${formatDate(cycle.due_on)}`}>#{cycle.sequence}</th>)}</tr></thead>
          <tbody>{members.map((member) => <tr key={member.id} className="border-b last:border-0"><th scope="row" className="sticky left-0 z-10 max-w-40 truncate bg-card p-3 text-left font-medium">{member.name}</th>{cycles.map((cycle) => { const status = member.cells.get(cycle.id) ?? 'not_joined'; return <td key={cycle.id} className="p-2 text-center" aria-label={STATUS_MARK[status].label} title={STATUS_MARK[status].label}>{STATUS_MARK[status].mark}</td>; })}</tr>)}</tbody>
        </table>
      </div>
    </section>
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

function AddMemberDialog({ open, onClose, onAdd, onDone }: { open: boolean; onClose: () => void; onAdd: (a: { name: string; phone?: string; joinedOn?: string | null }) => Promise<string>; onDone: (name: string) => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [joinedOn, setJoinedOn] = useState(todayISO());
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useLock();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (n.length < 2) { setError('Enter a name of at least 2 characters.'); return; }
    if (!joinedOn || joinedOn > todayISO()) { setError('Choose a join date that is today or earlier.'); return; }
    void run(async () => {
      setError(null);
      try { await onAdd({ name: n, phone: phone.trim() || undefined, joinedOn: backdateOrNull(joinedOn) }); setName(''); setPhone(''); setJoinedOn(todayISO()); onDone(n); }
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
          <BackdateField id="reg-joined" label="Joined on" value={joinedOn} onChange={setJoinedOn} hint="Pick an earlier date to bring in a member from the old register. Weeks before this date show as not joined." />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-12 w-full rounded-xl" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Add to register</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RecordCashDialog({ open, onClose, members, currency, onRecord, onDone }: {
  open: boolean; onClose: () => void; members: { id: string; name: string; lineName: string }[]; currency: string;
  onRecord: (a: { memberId: string; amountMinor: number; method?: PaymentMethod; reference?: string; paidOn?: string | null }) => Promise<{ receipt_no: string }>;
  onDone: (receipt: string) => void;
}) {
  const [memberId, setMemberId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [reference, setReference] = useState('');
  const [paidOn, setPaidOn] = useState(todayISO());
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useLock();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!memberId) { setError('Choose a member.'); return; }
    const amountMinor = parseAmountToMinor(amount);
    if (!amountMinor) { setError('Enter an amount greater than zero, with no more than two decimal places.'); return; }
    if (!paidOn || paidOn > todayISO()) { setError('Choose a payment date that is today or earlier.'); return; }
    void run(async () => {
      setError(null);
      try {
        const r = await onRecord({ memberId, amountMinor, method, reference: reference.trim() || undefined, paidOn: backdateOrNull(paidOn) });
        setAmount(''); setReference(''); setMemberId(''); setPaidOn(todayISO()); onDone(r.receipt_no);
      } catch (c) { setError(friendlyError((c as Error).message)); }
    });
  };
  const sel = 'mt-1 h-12 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="rounded-2xl">
        <DialogHeader><DialogTitle>Record cash</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><Label htmlFor="cash-member">Member</Label><select id="cash-member" className={sel} value={memberId} onChange={(e) => setMemberId(e.target.value)}><option value="">Choose a member…</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.lineName}</option>)}</select></div>
          <div><Label htmlFor="cash-amount">Amount ({currency})</Label><Input id="cash-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="50.00" className="mt-1 h-12" /></div>
          <div><Label htmlFor="cash-method">Paid by</Label><select id="cash-method" className={sel} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>{(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((k) => <option key={k} value={k}>{PAYMENT_METHOD_LABELS[k]}</option>)}</select></div>
          <div><Label htmlFor="cash-ref">Reference (optional)</Label><Input id="cash-ref" value={reference} onChange={(e) => setReference(e.target.value)} className="mt-1 h-12" /></div>
          <BackdateField id="cash-date" label="Paid on" value={paidOn} onChange={setPaidOn} hint="Pick an earlier date to capture an old record. The books use this date; the entry time is still logged." />
          <p className="text-xs text-muted-foreground">This is recorded as verified straight away and posted to the group’s books.</p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-12 w-full rounded-xl" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Record and verify</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function JoiningFeeDialog({ open, onClose, members, amountLabel, onRecord, onDone }: {
  open: boolean; onClose: () => void; members: { id: string; name: string; lineName: string }[]; amountLabel: string;
  onRecord: (a: { memberId: string; channel?: PaymentMethod }) => Promise<{ receipt_no: string }>;
  onDone: (name: string, receipt: string) => void;
}) {
  const [memberId, setMemberId] = useState('');
  const [channel, setChannel] = useState<PaymentMethod>('cash');
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useLock();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const member = members.find((m) => m.id === memberId);
    if (!member) { setError('Choose a member.'); return; }
    void run(async () => {
      setError(null);
      try { const r = await onRecord({ memberId, channel }); setMemberId(''); onDone(member.name, r.receipt_no); }
      catch (c) {
        const msg = (c as Error).message;
        setError(/no joining fee due/i.test(msg) ? `${member.name} has no joining fee owing — it is already paid, or they joined before the fee was switched on.` : friendlyError(msg));
      }
    });
  };
  const sel = 'mt-1 h-12 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="rounded-2xl">
        <DialogHeader><DialogTitle>Record joining fee</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><Label htmlFor="fee-member">Member</Label><select id="fee-member" className={sel} value={memberId} onChange={(e) => setMemberId(e.target.value)}><option value="">Choose a member…</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.lineName}</option>)}</select></div>
          <div><Label htmlFor="fee-method">Paid by</Label><select id="fee-method" className={sel} value={channel} onChange={(e) => setChannel(e.target.value as PaymentMethod)}>{(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((k) => <option key={k} value={k}>{PAYMENT_METHOD_LABELS[k]}</option>)}</select></div>
          <p className="text-xs text-muted-foreground">The full fee the member owes is recorded as paid (group fee: {amountLabel}). It goes to the group’s income, not to the member’s savings.</p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-12 w-full rounded-xl" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Record joining fee</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
