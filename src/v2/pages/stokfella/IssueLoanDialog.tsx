import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { friendlyError } from '@/v2/components/countries';
import type { IssueLoanInput } from '@/v2/lib/stokfella/types';
import type { CommitteeMember } from '@/v2/pages/committee/useCommittee';
import { inputDate, parseAmountToMinor } from '@/v2/pages/pool/pool-utils';
import { ChannelSelect, MemberSelect } from './MoneyFields';
import { parseInterestRateToBps, type MoneyChannel } from './stokfella-utils';
import { useActionLock } from './useActionLock';

interface IssueLoanDialogProps {
  open: boolean;
  organizationId: string;
  currency: string;
  members: CommitteeMember[];
  onClose: () => void;
  onIssue: (input: IssueLoanInput) => Promise<string>;
  onDone: (memberName: string) => void;
}

export function IssueLoanDialog({ open, organizationId, currency, members, onClose, onIssue, onDone }: IssueLoanDialogProps) {
  const [memberId, setMemberId] = useState('');
  const [principal, setPrincipal] = useState('');
  const [interestRate, setInterestRate] = useState('');
  const [dueOn, setDueOn] = useState('');
  const [channel, setChannel] = useState<MoneyChannel>('cash');
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useActionLock();

  useEffect(() => {
    if (open) { setMemberId(''); setPrincipal(''); setInterestRate(''); setDueOn(''); setChannel('cash'); setError(null); }
  }, [open]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const principalMinor = parseAmountToMinor(principal);
    const interestRateBps = parseInterestRateToBps(interestRate);
    const member = members.find((item) => item.id === memberId);
    if (!member) { setError('Choose the member receiving this loan.'); return; }
    if (!principalMinor) { setError('Enter a principal greater than zero, with no more than two decimal places.'); return; }
    if (interestRateBps === null) { setError('Enter an interest rate of zero or more, with no more than two decimal places.'); return; }
    if (!dueOn) { setError('Choose the repayment due date.'); return; }
    void run(async () => {
      setError(null);
      try {
        await onIssue({ organizationId, memberId, principalMinor, interestRateBps, dueOn, channel });
        onDone(member.display_name);
      } catch (cause) {
        setError(friendlyError((cause as Error).message));
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next && !busy) onClose(); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl">
        <DialogHeader><DialogTitle>Issue a group loan</DialogTitle><DialogDescription>The server records flat simple interest and posts the principal. Loan debt stays separate from the member’s savings.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <MemberSelect id="loan-member" value={memberId} members={members} onChange={setMemberId} />
          <div><Label htmlFor="loan-principal">Principal ({currency})</Label><Input id="loan-principal" inputMode="decimal" value={principal} onChange={(event) => setPrincipal(event.target.value)} placeholder="1 000.00" className="mt-1 h-12 rounded-xl" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="loan-interest">Flat interest (%)</Label><Input id="loan-interest" inputMode="decimal" value={interestRate} onChange={(event) => setInterestRate(event.target.value)} placeholder="10" className="mt-1 h-12 rounded-xl" /></div>
            <div><Label htmlFor="loan-due">Due date</Label><Input id="loan-due" type="date" min={inputDate(new Date())} value={dueOn} onChange={(event) => setDueOn(event.target.value)} className="mt-1 h-12 rounded-xl" /></div>
          </div>
          <ChannelSelect id="loan-channel" value={channel} onChange={setChannel} />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter className="gap-2 sm:space-x-0"><Button type="button" variant="outline" className="h-11 rounded-xl" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" className="h-11 rounded-xl" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Issue loan</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
