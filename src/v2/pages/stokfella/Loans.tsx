import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, HandCoins, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBox } from '@/v2/components/Shell';
import { useStokfella } from '@/v2/lib/stokfella/useStokfella';
import type { Loan } from '@/v2/lib/stokfella/types';
import { isCommitteeRole } from '@/v2/pages/committee/committee-utils';
import { useCommittee } from '@/v2/pages/committee/useCommittee';
import { formatDate, formatMoney } from '@/v2/pages/pool/pool-utils';
import { usePoolPage } from '@/v2/pages/pool/usePoolPage';
import { GainPageFrame } from './GainPageFrame';
import { IssueLoanDialog } from './IssueLoanDialog';
import { RepaymentDialog } from './RepaymentDialog';
import { canManageGainMoney, formatInterestRate, isGainSideTemplate, LOAN_STATUS_LABELS } from './stokfella-utils';

export default function Loans() {
  const page = usePoolPage();
  const { membership, ready } = page;
  const gainSide = membership ? isGainSideTemplate(membership.organization.template) : false;
  const organizationId = ready && gainSide ? page.activeOrg?.id : undefined;
  const stokfella = useStokfella(organizationId);
  const canManage = membership ? canManageGainMoney(membership.role) : false;
  const committeeAccess = membership ? isCommitteeRole(membership.role) : false;
  const committee = useCommittee(committeeAccess ? organizationId : undefined);
  const queryClient = useQueryClient();
  const [issueOpen, setIssueOpen] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const currency = membership?.organization.currency ?? 'ZAR';
  const activeMembers = committee.members.filter((member) => member.status === 'active');

  const memberName = (loan: Loan) => {
    if (!committeeAccess) return 'Your loan';
    return committee.members.find((member) => member.id === loan.member_id)?.display_name ?? 'Member record unavailable';
  };
  const retry = () => queryClient.invalidateQueries({ queryKey: ['v2', 'stokfella'] });

  return (
    <GainPageFrame page={page} title="Group loans" description="Flat simple interest, recorded by money officers. Loan debt stays separate from savings and never reduces a member’s savings balance.">
      {!membership || !gainSide ? (
        membership && <div className="rounded-2xl bg-card p-6 shadow-sm"><p className="font-semibold">For contribution-pool groups</p><p className="mt-1 text-sm leading-6 text-muted-foreground">Loans are gain-side tools and are not available for burial societies or community funeral groups.</p></div>
      ) : (
        <>
          {canManage && <Button className="h-12 w-full rounded-xl" disabled={committee.isLoading || Boolean(committee.errors.members) || activeMembers.length === 0} onClick={() => { setNotice(null); setIssueOpen(true); }}><Plus className="mr-2 h-4 w-4" />Issue loan</Button>}
          {notice && <p role="status" className="mt-4 flex gap-2 rounded-2xl bg-success/10 p-4 text-sm"><CheckCircle2 className="h-5 w-5 shrink-0 text-success" />{notice}</p>}
          {stokfella.isLoading || (committeeAccess && committee.isLoading) ? (
            <div className="mt-6 space-y-3" aria-busy="true"><Skeleton className="h-56 rounded-2xl" /><Skeleton className="h-56 rounded-2xl" /></div>
          ) : stokfella.errors.loans ? (
            <div className="mt-6"><ErrorBox message={stokfella.errors.loans.message} onRetry={() => void retry()} /></div>
          ) : (
            <section className="mt-6" aria-labelledby="loan-list-title">
              <h2 id="loan-list-title" className="text-sm font-bold uppercase tracking-wider text-muted-foreground">{committeeAccess ? 'Group loan book' : 'My loans'}</h2>
              {stokfella.loans.length === 0 ? (
                <div className="mt-3 rounded-2xl border border-dashed p-6 text-center"><HandCoins className="mx-auto h-7 w-7 text-muted-foreground" /><p className="mt-3 font-semibold">No loans yet</p><p className="mt-1 text-sm leading-6 text-muted-foreground">{canManage ? 'Issue a loan only when the group has approved the member and terms.' : 'Your loan will appear here after a treasurer or vice-treasurer issues it.'}</p></div>
              ) : (
                <ul className="mt-3 space-y-3">
                  {stokfella.loans.map((loan) => (
                    <li key={loan.id} className="rounded-2xl bg-card p-5 shadow-sm">
                      <div className="flex items-start justify-between gap-3"><div><h3 className="font-extrabold">{memberName(loan)}</h3><p className="mt-1 text-xs text-muted-foreground">Issued {formatDate(loan.issued_on)}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${loan.status === 'active' ? 'bg-accent/20 text-foreground' : 'bg-muted text-muted-foreground'}`}>{LOAN_STATUS_LABELS[loan.status]}</span></div>
                      <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 text-sm">
                        <div><dt className="text-muted-foreground">Principal</dt><dd className="mt-0.5 font-semibold">{formatMoney(loan.principal_minor, currency)}</dd></div>
                        <div><dt className="text-muted-foreground">Flat interest · {formatInterestRate(loan.interest_rate_bps)}</dt><dd className="mt-0.5 font-semibold">{formatMoney(loan.total_interest_minor, currency)}</dd></div>
                        <div><dt className="text-muted-foreground">Principal repaid</dt><dd className="mt-0.5 font-semibold">{formatMoney(loan.repaid_principal_minor, currency)}</dd></div>
                        <div><dt className="text-muted-foreground">Interest repaid</dt><dd className="mt-0.5 font-semibold">{formatMoney(loan.repaid_interest_minor, currency)}</dd></div>
                        <div><dt className="text-muted-foreground">Due date</dt><dd className="mt-0.5 font-semibold">{formatDate(loan.due_on)}</dd></div>
                      </dl>
                      {canManage && loan.status === 'active' && <Button variant="outline" className="mt-5 h-11 w-full rounded-xl" onClick={() => { setNotice(null); setSelectedLoan(loan); }}>Record repayment</Button>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          {canManage && committee.errors.members && <div className="mt-4"><ErrorBox message={committee.errors.members.message} /></div>}
          {canManage && !committee.isLoading && activeMembers.length === 0 && <p className="mt-4 text-sm text-muted-foreground">Add an active member before issuing a loan.</p>}
          {organizationId && (
            <>
              {canManage && <IssueLoanDialog open={issueOpen} organizationId={organizationId} currency={currency} members={activeMembers} onClose={() => setIssueOpen(false)} onIssue={stokfella.issueLoan} onDone={(name) => { setIssueOpen(false); setNotice(`Loan issued to ${name}.`); }} />}
              {canManage && <RepaymentDialog loan={selectedLoan} memberName={selectedLoan ? memberName(selectedLoan) : ''} organizationId={organizationId} currency={currency} onClose={() => setSelectedLoan(null)} onRecord={stokfella.recordRepayment} onDone={(receipt) => { setSelectedLoan(null); setNotice(`Repayment recorded. Receipt ${receipt}.`); }} />}
            </>
          )}
        </>
      )}
    </GainPageFrame>
  );
}
