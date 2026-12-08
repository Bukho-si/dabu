import { ArrowDownToLine, ArrowUpFromLine, CalendarClock, CheckCircle2, HandCoins, WalletCards } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBox } from '@/v2/components/Shell';
import { PoolPageFrame } from './PoolPageFrame';
import { usePoolPage } from './usePoolPage';
import { formatDate, formatMoney } from './pool-utils';

export default function Statement() {
  const page = usePoolPage();
  const { pool, membership } = page;
  const currency = membership?.organization.currency ?? 'ZAR';
  const statement = pool.statement;
  const items = [
    { label: 'Savings', value: statement.savings_balance_minor, description: 'Your savings held by the group', icon: WalletCards, emphasis: true, wide: true },
    { label: 'Paid ahead', value: statement.advance_credit_minor, description: 'Advance credit used on your next cycles', icon: ArrowUpFromLine, emphasis: false, wide: false },
    { label: 'Arrears', value: statement.arrears_minor, description: 'Open obligations still outstanding', icon: CalendarClock, emphasis: false, wide: false },
    { label: 'Verified contributions', value: statement.contributions_minor, description: 'Payments accepted by an officer', icon: ArrowDownToLine, emphasis: false, wide: true },
  ];

  return (
    <PoolPageFrame page={page} title="My statement" description="Your position in this group, calculated from its ledger and verified payment records.">
      {pool.isLoading ? (
        <div className="grid grid-cols-2 gap-3" aria-busy="true"><Skeleton className="h-40 rounded-2xl" /><Skeleton className="h-40 rounded-2xl" /><Skeleton className="h-32 rounded-2xl" /><Skeleton className="h-32 rounded-2xl" /></div>
      ) : pool.errors.statement ? (
        <ErrorBox message={pool.errors.statement.message} onRetry={() => void page.retryPool()} />
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3">
            {items.map(({ label, value, description, icon: Icon, emphasis, wide }) => (
              <div key={label} className={`rounded-2xl p-5 ${wide ? 'col-span-2' : ''} ${emphasis ? 'bg-primary text-primary-foreground shadow-lg' : 'bg-card shadow-sm'}`}>
                <dt className={`flex items-center gap-2 text-sm font-semibold ${emphasis ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}><Icon className={`h-4 w-4 ${emphasis ? 'text-accent' : ''}`} />{label}</dt>
                <dd className={`mt-3 break-words font-extrabold tracking-tight ${emphasis ? 'text-3xl' : 'text-xl'}`}>{formatMoney(value, currency)}</dd>
                <dd className={`mt-2 text-xs leading-5 ${emphasis ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>{description}</dd>
              </div>
            ))}
          </dl>
          {statement.up_to_date && <p className="mt-3 flex items-center gap-2 rounded-2xl bg-success/10 p-4 text-sm font-semibold"><CheckCircle2 className="h-5 w-5 text-success" />You’re up to date.</p>}
          <section aria-labelledby="loan-title" className="mt-5 rounded-2xl bg-card p-5 shadow-sm">
            <h2 id="loan-title" className="flex items-center gap-2 text-sm font-bold"><HandCoins className="h-4 w-4" />My loan<span className="ml-auto text-xs font-normal text-muted-foreground">kept separate from savings</span></h2>
            {statement.loan_status ? (
              <>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div><dt className="text-muted-foreground">Principal owed</dt><dd className="mt-0.5 font-bold">{formatMoney(statement.principal_outstanding_minor, currency)}</dd></div>
                  <div><dt className="text-muted-foreground">Interest owed</dt><dd className="mt-0.5 font-bold">{formatMoney(statement.interest_outstanding_minor, currency)}</dd></div>
                  <div><dt className="text-muted-foreground">Due</dt><dd className="mt-0.5 font-bold">{statement.loan_due_on ? formatDate(statement.loan_due_on) : '—'}</dd></div>
                </dl>
                {statement.loan_is_overdue && <p className="mt-3 rounded-xl bg-destructive/10 p-3 text-xs font-semibold text-destructive">Overdue. It stays open until the sharing date as long as you keep paying your subs.</p>}
              </>
            ) : <p className="mt-2 text-sm text-muted-foreground">No active loan.</p>}
          </section>
          <p className="mt-5 text-center text-xs leading-5 text-muted-foreground">These figures come directly from the group’s statement calculation. The app does not add up balances on your device.</p>
        </>
      )}
    </PoolPageFrame>
  );
}
