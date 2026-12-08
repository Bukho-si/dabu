import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { friendlyError } from '@/v2/components/countries';
import type { Loan } from '@/v2/lib/stokfella/types';
import { useActionLock } from './useActionLock';

interface Props { loan: Loan | null; memberName: string; onClose: () => void; onConfirm: (loanId: string) => Promise<void>; onDone: () => void }

export function DefaultLoanDialog({ loan, memberName, onClose, onConfirm, onDone }: Props) {
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useActionLock();
  useEffect(() => { if (loan) setError(null); }, [loan]);
  const confirm = () => {
    if (!loan) return;
    void run(async () => {
      try { await onConfirm(loan.id); onDone(); } catch (e) { setError(friendlyError((e as Error).message)); }
    });
  };
  return (
    <AlertDialog open={Boolean(loan)} onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>Mark {memberName}'s loan defaulted?</AlertDialogTitle>
          <AlertDialogDescription>Only do this after the committee has agreed. The loan stops taking repayments here, the amount owed stays on record, and the decision is logged. Savings are not touched.</AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <Button variant="destructive" disabled={busy} onClick={confirm}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Mark defaulted</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
