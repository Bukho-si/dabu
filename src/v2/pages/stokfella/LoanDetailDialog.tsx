import { useQueryClient } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ErrorBox } from '@/v2/components/Shell';
import { useLoanHistory } from '@/v2/lib/stokfella/useStokfella';
import type { Loan } from '@/v2/lib/stokfella/types';
import { formatDate, formatMoney } from '@/v2/pages/pool/pool-utils';
import { buildLoanTimeline } from './loan-history-utils';
import { LOAN_STATUS_LABELS } from './stokfella-utils';

interface Props { loan: Loan | null; memberName: string; organizationId: string; currency: string; onClose: () => void }

export function LoanDetailDialog({ loan, memberName, organizationId, currency, onClose }: Props) {
  const history = useLoanHistory(loan ? organizationId : undefined, loan?.id);
  const queryClient = useQueryClient();
  const timeline = loan && history.data ? buildLoanTimeline(loan, history.data) : null;
  return (
    <Dialog open={Boolean(loan)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle>{memberName}</DialogTitle>
          <DialogDescription>{loan ? `Issued ${formatDate(loan.issued_on)} · due ${formatDate(loan.due_on)} · ${LOAN_STATUS_LABELS[loan.status]}` : ''}</DialogDescription>
        </DialogHeader>
        {history.isLoading ? (
          <div className="space-y-2" aria-busy="true"><Skeleton className="h-12 rounded-xl" /><Skeleton className="h-12 rounded-xl" /></div>
        ) : history.error ? (
          <ErrorBox message={(history.error as Error).message} onRetry={() => void queryClient.invalidateQueries({ queryKey: ['v2', 'stokfella', 'loanHistory'] })} />
        ) : timeline && (
          <ol className="space-y-2 text-sm" aria-label="Loan history">
            <li className="flex justify-between rounded-xl bg-muted p-3"><span>Loan issued (principal + interest)</span><span className="font-bold">{formatMoney(timeline.opening_minor, currency)}</span></li>
            {timeline.rows.length === 0 && <li className="p-3 text-muted-foreground">No repayments or penalties yet.</li>}
            {timeline.rows.map((row, i) => (
              <li key={i} className="rounded-xl border p-3">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold">{row.kind === 'repayment' ? 'Repayment' : 'Penalty'} · {formatDate(row.event_date)}</span>
                  <span className={`font-bold ${row.kind === 'penalty' ? 'text-destructive' : 'text-success'}`}>{row.kind === 'penalty' ? '+' : '−'}{formatMoney(row.amount_minor, currency)}</span>
                </div>
                {row.kind === 'repayment' && <p className="mt-1 text-xs text-muted-foreground">Principal {formatMoney(row.principal_minor, currency)} · interest {formatMoney(row.interest_minor, currency)}</p>}
                {row.memo && <p className="mt-1 text-xs text-muted-foreground">{row.memo}</p>}
                <p className="mt-1 text-xs">Balance after: <span className="font-semibold">{formatMoney(row.balance_after_minor, currency)}</span></p>
              </li>
            ))}
            <li className="flex justify-between rounded-xl bg-accent/20 p-3"><span className="font-semibold">Still owed</span><span className="font-extrabold">{formatMoney(timeline.closing_minor, currency)}</span></li>
          </ol>
        )}
      </DialogContent>
    </Dialog>
  );
}
