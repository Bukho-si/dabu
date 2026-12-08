import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { friendlyError } from '@/v2/components/countries';
import type { CreateRoundInput, RoundKind } from '@/v2/lib/stokfella/types';
import { parseAmountToMinor } from '@/v2/pages/pool/pool-utils';
import { useActionLock } from './useActionLock';

interface CreateRoundDialogProps {
  open: boolean;
  organizationId: string;
  currency: string;
  onClose: () => void;
  onCreate: (input: CreateRoundInput) => Promise<string>;
  onDone: (name: string) => void;
}

export function CreateRoundDialog({ open, organizationId, currency, onClose, onCreate, onDone }: CreateRoundDialogProps) {
  const [name, setName] = useState('');
  const [kind, setKind] = useState<RoundKind>('rotating');
  const [purpose, setPurpose] = useState('cash');
  const [frequency, setFrequency] = useState('weekly');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useActionLock();

  useEffect(() => {
    if (open) { setName(''); setKind('rotating'); setPurpose('cash'); setFrequency('weekly'); setAmount(''); setError(null); }
  }, [open]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const amountMinor = parseAmountToMinor(amount);
    if (trimmedName.length < 2) { setError('Enter a round name of at least 2 characters.'); return; }
    if (!amountMinor) { setError('Enter an amount greater than zero, with no more than two decimal places.'); return; }
    void run(async () => {
      setError(null);
      try {
        await onCreate({ organizationId, name: trimmedName, kind, purpose: purpose.trim() || 'cash', frequency, amountMinor });
        onDone(trimmedName);
      } catch (cause) {
        setError(friendlyError((cause as Error).message));
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next && !busy) onClose(); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl">
        <DialogHeader><DialogTitle>Create a round</DialogTitle><DialogDescription>Set the shared contribution and whether the money is pooled or paid to members in rotation.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><Label htmlFor="round-name">Round name</Label><Input id="round-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} placeholder="e.g. Weekly grocery round" className="mt-1 h-12 rounded-xl" /></div>
          <div><Label htmlFor="round-kind">Round type</Label><select id="round-kind" value={kind} onChange={(event) => setKind(event.target.value as RoundKind)} className="mt-1 h-12 w-full rounded-xl border border-input bg-background px-3 text-sm"><option value="rotating">Rotating payout</option><option value="cash_pool">Cash pool</option></select></div>
          <div><Label htmlFor="round-purpose">Purpose</Label><Input id="round-purpose" value={purpose} onChange={(event) => setPurpose(event.target.value)} maxLength={80} placeholder="groceries, livestock, meat or cash" className="mt-1 h-12 rounded-xl" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="round-frequency">Frequency</Label><select id="round-frequency" value={frequency} onChange={(event) => setFrequency(event.target.value)} className="mt-1 h-12 w-full rounded-xl border border-input bg-background px-3 text-sm"><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div>
            <div><Label htmlFor="round-amount">Per member ({currency})</Label><Input id="round-amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="50.00" className="mt-1 h-12 rounded-xl" /></div>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter className="gap-2 sm:space-x-0"><Button type="button" variant="outline" className="h-11 rounded-xl" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" className="h-11 rounded-xl" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create round</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
