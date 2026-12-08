import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ErrorBox } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import type { FuneralChannel, FuneralEvent, RecordFuneralContributionInput } from '@/v2/lib/funeral/types';
import type { CommitteeMember } from '@/v2/pages/committee/useCommittee';
import { formatMoney, parseAmountToMinor } from '@/v2/pages/pool/pool-utils';
import { BackdateField, backdateOrNull, todayISO } from '../BackdateField';

export function ContributionDialog({ member, event, currency, organizationId, onClose, onRecord, onDone }: { member: CommitteeMember | null; event: FuneralEvent; currency: string; organizationId: string; onClose: () => void; onRecord: (input: RecordFuneralContributionInput) => Promise<{ receipt_no: string }>; onDone: (receipt: string, memberName: string) => void }) {
  const [amount, setAmount] = useState('');
  const [channel, setChannel] = useState<FuneralChannel>('cash');
  const [paidBy, setPaidBy] = useState('');
  const [reference, setReference] = useState('');
  const [paidOn, setPaidOn] = useState(todayISO());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSubmit = useRef(0);

  useEffect(() => {
    if (member) { setAmount((event.target_per_member_minor / 100).toFixed(2)); setChannel('cash'); setPaidBy(''); setReference(''); setPaidOn(todayISO()); setError(null); }
  }, [event.target_per_member_minor, member]);

  const submit = (formEvent: FormEvent) => {
    formEvent.preventDefault();
    const now = Date.now();
    if (!member || busy || now - lastSubmit.current < 500) return;
    const amountMinor = parseAmountToMinor(amount);
    if (!amountMinor) { setError('Enter an amount greater than zero, with no more than two decimal places.'); return; }
    if (!paidOn || paidOn > todayISO()) { setError('Choose a payment date that is today or earlier.'); return; }
    lastSubmit.current = now;
    setBusy(true);
    setError(null);
    void onRecord({ organizationId, eventId: event.id, memberId: member.id, amountMinor, channel, paidBy: paidBy.trim(), reference: reference.trim(), paidOn: backdateOrNull(paidOn) }).then((result) => onDone(result.receipt_no, member.display_name)).catch((cause) => setError(friendlyError((cause as Error).message))).finally(() => setBusy(false));
  };

  return <Dialog open={Boolean(member)} onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent className="w-[calc(100%-2rem)] rounded-2xl"><DialogHeader><DialogTitle>Record for {member?.display_name}</DialogTitle><DialogDescription>The member receives the credit. If a child, relative or neighbour supplied the money, enter their name below.</DialogDescription></DialogHeader><form onSubmit={submit} className="space-y-4"><div className="rounded-xl bg-muted p-3 text-sm"><span className="text-muted-foreground">Event target: </span><span className="font-semibold">{formatMoney(event.target_per_member_minor, currency)} per member</span></div><div><Label htmlFor="funeral-amount">Amount received ({currency})</Label><Input id="funeral-amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} className="mt-1 h-12 rounded-xl" /></div><div><Label htmlFor="funeral-channel">Payment channel</Label><select id="funeral-channel" value={channel} onChange={(event) => setChannel(event.target.value as FuneralChannel)} className="mt-1 h-12 w-full rounded-xl border border-input bg-background px-3 text-sm"><option value="cash">Cash</option><option value="bank">Bank transfer</option><option value="mobile_money">Mobile money</option></select></div><div><Label htmlFor="funeral-paid-by">Paid by (if not the member)</Label><Input id="funeral-paid-by" value={paidBy} onChange={(event) => setPaidBy(event.target.value)} placeholder="e.g. Thabo, member’s son" maxLength={120} className="mt-1 h-12 rounded-xl" /><p className="mt-1 text-xs text-muted-foreground">This is an audit note only; the tick and credit stay with {member?.display_name}.</p></div><div><Label htmlFor="funeral-reference">Reference (optional)</Label><Input id="funeral-reference" value={reference} onChange={(event) => setReference(event.target.value)} className="mt-1 h-12 rounded-xl" /></div><BackdateField id="funeral-paid-on" label="Paid on" value={paidOn} onChange={setPaidOn} hint="Pick an earlier date to capture an old record from the paper sheet." />{error && <ErrorBox message={error} />}<DialogFooter className="gap-2 sm:space-x-0"><Button type="button" variant="outline" className="h-11 rounded-xl" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" className="h-11 rounded-xl" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Record contribution</Button></DialogFooter></form></DialogContent></Dialog>;
}
