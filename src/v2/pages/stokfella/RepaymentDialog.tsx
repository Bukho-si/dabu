import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { friendlyError } from '@/v2/components/countries';
import type { Loan, RecordRepaymentInput } from '@/v2/lib/stokfella/types';
import { formatMoney } from '@/v2/pages/pool/pool-utils';
import { ChannelSelect } from './MoneyFields';
import { parseRepaymentSplit, type MoneyChannel } from './stokfella-utils';
import { useActionLock } from './useActionLock';

interface RepaymentDialogProps {
  loan: Loan | null;
  memberName: string;
  organizationId: string;
  currency: string;
  onClose: () => void;
  onRecord: (input: RecordRepaymentInput) => Promise<{ receipt_no: string }>;
  onDone: (receipt: string) => void;
}

export function RepaymentDialog({ loan, memberName, organizationId, currency, onClose, onRecord, onDone }: RepaymentDialogProps) {
  const [principal, setPrincipal] = useState('');
  const [interest, setInterest] = useState('');
  const [channel, setChannel] = useState<MoneyChannel>('cash');
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useActionLock();
  const split = parseRepaymentSplit(principal, interest);

  useEffect(() => {
    if (loan) { setPrincipal(''); setInterest(''); setChannel('cash'); setError(null); }
  }, [loan]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!loan) return;
    if (!split) { setError('Enter the principal and interest portions. At least one portion must be greater than zero.'); return; }
    void run(async () => {
      setError(null);
      try {
        const result = await onRecord({ organizationId, loanId: loan.id, ...split, channel });
        onDone(result.receipt_no);
      } catch (cause) {
        setError(friendlyError((cause as Error).message));
      }
    });
  };

  return (
    <Dialog open={Boolean(loan)} onOpenChange={(next) => { if (!next && !busy) onClose(); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl">
        <DialogHeader><DialogTitle>Record repayment</DialogTitle><DialogDescription>{memberName} · Split the money received into principal and interest. Their sum is sent as the exact repayment total.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="repayment-principal">Principal ({currency})</Label><Input id="repayment-principal" inputMode="decimal" value={principal} onChange={(event) => setPrincipal(event.target.value)} placeholder="100.00" className="mt-1 h-12 rounded-xl" /></div>
            <div><Label htmlFor="repayment-interest">Interest ({currency})</Label><Input id="repayment-interest" inputMode="decimal" value={interest} onChange={(event) => setInterest(event.target.value)} placeholder="10.00" className="mt-1 h-12 rounded-xl" /></div>
          </div>
          {split && <p className="rounded-xl bg-muted p-3 text-sm"><span className="text-muted-foreground">Total received: </span><span className="font-bold">{formatMoney(split.amountMinor, currency)}</span></p>}
          <ChannelSelect id="repayment-channel" value={channel} onChange={setChannel} />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter className="gap-2 sm:space-x-0"><Button type="button" variant="outline" className="h-11 rounded-xl" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" className="h-11 rounded-xl" disabled={busy || !split}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Record repayment</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
