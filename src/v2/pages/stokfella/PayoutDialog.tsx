import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { friendlyError } from '@/v2/components/countries';
import type { DisburseInput, Round } from '@/v2/lib/stokfella/types';
import type { CommitteeMember } from '@/v2/pages/committee/useCommittee';
import { parseAmountToMinor } from '@/v2/pages/pool/pool-utils';
import { ChannelSelect, MemberSelect } from './MoneyFields';
import type { MoneyChannel } from './stokfella-utils';
import { useActionLock } from './useActionLock';

interface PayoutDialogProps {
  open: boolean;
  organizationId: string;
  currency: string;
  members: CommitteeMember[];
  rounds: Round[];
  onClose: () => void;
  onDisburse: (input: DisburseInput) => Promise<{ receipt_no: string }>;
  onDone: (receipt: string, memberName: string) => void;
}

export function PayoutDialog({ open, organizationId, currency, members, rounds, onClose, onDisburse, onDone }: PayoutDialogProps) {
  const [memberId, setMemberId] = useState('');
  const [roundId, setRoundId] = useState('');
  const [amount, setAmount] = useState('');
  const [channel, setChannel] = useState<MoneyChannel>('cash');
  const [reference, setReference] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useActionLock();

  useEffect(() => {
    if (open) { setMemberId(''); setRoundId(''); setAmount(''); setChannel('cash'); setReference(''); setError(null); }
  }, [open]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const amountMinor = parseAmountToMinor(amount);
    const member = members.find((item) => item.id === memberId);
    if (!member) { setError('Choose the member receiving this payout.'); return; }
    if (!amountMinor) { setError('Enter an amount greater than zero, with no more than two decimal places.'); return; }
    void run(async () => {
      setError(null);
      try {
        const result = await onDisburse({ organizationId, memberId, amountMinor, channel, roundId: roundId || null, reference: reference.trim() || undefined });
        onDone(result.receipt_no, member.display_name);
      } catch (cause) {
        setError(friendlyError((cause as Error).message));
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next && !busy) onClose(); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl">
        <DialogHeader><DialogTitle>Pay out member savings</DialogTitle><DialogDescription>This distributes the member’s own verified savings. The server rejects any payout above their available savings, so a round cannot create debt.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <MemberSelect id="payout-member" value={memberId} members={members} onChange={setMemberId} />
          <div><Label htmlFor="payout-round">Round (optional)</Label><select id="payout-round" value={roundId} onChange={(event) => setRoundId(event.target.value)} className="mt-1 h-12 w-full rounded-xl border border-input bg-background px-3 text-sm"><option value="">No specific round</option>{rounds.filter((round) => round.status === 'open').map((round) => <option key={round.id} value={round.id}>{round.name}</option>)}</select></div>
          <div><Label htmlFor="payout-amount">Payout amount ({currency})</Label><Input id="payout-amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="500.00" className="mt-1 h-12 rounded-xl" /></div>
          <ChannelSelect id="payout-channel" value={channel} onChange={setChannel} />
          <div><Label htmlFor="payout-reference">Reference (optional)</Label><Input id="payout-reference" value={reference} onChange={(event) => setReference(event.target.value)} maxLength={120} className="mt-1 h-12 rounded-xl" /></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter className="gap-2 sm:space-x-0"><Button type="button" variant="outline" className="h-11 rounded-xl" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" className="h-11 rounded-xl" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Record payout</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
