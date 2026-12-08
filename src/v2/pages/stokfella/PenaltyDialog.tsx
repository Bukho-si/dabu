import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { friendlyError } from '@/v2/components/countries';
import type { Loan } from '@/v2/lib/stokfella/types';
import { parseAmountToMinor } from '@/v2/pages/pool/pool-utils';
import { useActionLock } from './useActionLock';

interface Props {
  loan: Loan | null; memberName: string; currency: string;
  onClose: () => void;
  onRecord: (a: { loanId: string; penaltyMinor: number; memo?: string }) => Promise<void>;
  onDone: () => void;
}

export function PenaltyDialog({ loan, memberName, currency, onClose, onRecord, onDone }: Props) {
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useActionLock();
  useEffect(() => { if (loan) { setAmount(''); setMemo(''); setError(null); } }, [loan]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!loan) return;
    const penaltyMinor = parseAmountToMinor(amount);
    if (!penaltyMinor) { setError('Enter a penalty greater than zero, with no more than two decimal places.'); return; }
    if (memo.trim().length < 3) { setError('Say why — for example the committee meeting that approved it.'); return; }
    void run(async () => {
      setError(null);
      try { await onRecord({ loanId: loan.id, penaltyMinor, memo: memo.trim() }); onDone(); }
      catch (c) { setError(friendlyError((c as Error).message)); }
    });
  };

  return (
    <Dialog open={Boolean(loan)} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="w-[calc(100%-2rem)] rounded-2xl">
        <DialogHeader><DialogTitle>Add late penalty</DialogTitle><DialogDescription>{memberName} · The loan stays overdue, not written off. The penalty is added to the interest owed and recorded in the audit trail.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><Label htmlFor="penalty-amount">Penalty ({currency})</Label><Input id="penalty-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="50.00" className="mt-1 h-12 rounded-xl" /></div>
          <div><Label htmlFor="penalty-memo">Reason</Label><Input id="penalty-memo" value={memo} onChange={(e) => setMemo(e.target.value)} maxLength={200} placeholder="Approved at committee meeting 5 Dec" className="mt-1 h-12 rounded-xl" /></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-12 w-full rounded-xl" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Record penalty</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
