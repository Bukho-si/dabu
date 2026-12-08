import { useRef, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ErrorBox } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import type { FuneralEvent } from '@/v2/lib/funeral/types';
import { parseAmountToMinor } from '@/v2/pages/pool/pool-utils';

export function DisburseDialog({ open, event, currency, onClose, onDisburse, onDone }: { open: boolean; event: FuneralEvent; currency: string; onClose: () => void; onDisburse: (args: { eventId: string; recipientName: string; amountMinor: number; reference?: string }) => Promise<void>; onDone: (recipient: string) => void }) {
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSubmit = useRef(0);

  const submit = (formEvent: FormEvent) => {
    formEvent.preventDefault();
    const now = Date.now();
    if (busy || now - lastSubmit.current < 500) return;
    const amountMinor = parseAmountToMinor(amount);
    if (!recipient.trim()) { setError('Enter the family recipient’s name.'); return; }
    if (!amountMinor) { setError('Enter the handover amount, with no more than two decimal places.'); return; }
    lastSubmit.current = now;
    setBusy(true);
    setError(null);
    void onDisburse({ eventId: event.id, recipientName: recipient.trim(), amountMinor, reference: reference.trim() || undefined }).then(() => { setRecipient(''); setAmount(''); setReference(''); onDone(recipient.trim()); }).catch((cause) => setError(friendlyError((cause as Error).message))).finally(() => setBusy(false));
  };

  return <Dialog open={open} onOpenChange={(next) => { if (!next && !busy) onClose(); }}><DialogContent className="w-[calc(100%-2rem)] rounded-2xl"><DialogHeader><DialogTitle>Record the family handover</DialogTitle><DialogDescription>This posts the handover to the funeral fund and stops further contributions. Check the recipient and amount with the committee.</DialogDescription></DialogHeader><form onSubmit={submit} className="space-y-4"><div><Label htmlFor="handover-recipient">Family recipient</Label><Input id="handover-recipient" value={recipient} onChange={(event) => setRecipient(event.target.value)} maxLength={120} className="mt-1 h-12 rounded-xl" /></div><div><Label htmlFor="handover-amount">Amount handed over ({currency})</Label><Input id="handover-amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" className="mt-1 h-12 rounded-xl" /></div><div><Label htmlFor="handover-reference">Reference or handover note (optional)</Label><Input id="handover-reference" value={reference} onChange={(event) => setReference(event.target.value)} maxLength={200} className="mt-1 h-12 rounded-xl" /></div>{error && <ErrorBox message={error} />}<DialogFooter className="gap-2 sm:space-x-0"><Button type="button" variant="outline" className="h-11 rounded-xl" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" className="h-11 rounded-xl" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Confirm handover</Button></DialogFooter></form></DialogContent></Dialog>;
}
