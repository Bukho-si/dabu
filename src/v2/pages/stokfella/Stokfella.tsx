import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, HandCoins, Plus, RefreshCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBox } from '@/v2/components/Shell';
import { useStokfella } from '@/v2/lib/stokfella/useStokfella';
import type { Round } from '@/v2/lib/stokfella/types';
import { useCommittee } from '@/v2/pages/committee/useCommittee';
import { formatMoney } from '@/v2/pages/pool/pool-utils';
import { usePoolPage } from '@/v2/pages/pool/usePoolPage';
import { CloseRoundDialog } from './CloseRoundDialog';
import { CreateRoundDialog } from './CreateRoundDialog';
import { GainPageFrame } from './GainPageFrame';
import { PayoutDialog } from './PayoutDialog';
import { canManageGainMoney, isGainSideTemplate, ROUND_KIND_LABELS } from './stokfella-utils';

export default function Stokfella() {
  const page = usePoolPage();
  const { membership, ready } = page;
  const gainSide = membership ? isGainSideTemplate(membership.organization.template) : false;
  const organizationId = ready && gainSide ? page.activeOrg?.id : undefined;
  const stokfella = useStokfella(organizationId);
  const canManage = membership ? canManageGainMoney(membership.role) : false;
  const committee = useCommittee(canManage ? organizationId : undefined);
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<'create' | 'payout' | null>(null);
  const [closingRound, setClosingRound] = useState<Round | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const currency = membership?.organization.currency ?? 'ZAR';
  const activeMembers = committee.members.filter((member) => member.status === 'active');

  const retry = () => queryClient.invalidateQueries({ queryKey: ['v2', 'stokfella'] });
  const openDialog = (next: 'create' | 'payout') => { setNotice(null); setDialog(next); };

  return (
    <GainPageFrame page={page} title="Stokfella rounds" description="Save together in a cash pool or rotating round. Every payout comes from the receiving member’s own verified savings — never new debt.">
      {!membership || !gainSide ? (
        membership && <div className="rounded-2xl bg-card p-6 shadow-sm"><p className="font-semibold">For contribution-pool groups</p><p className="mt-1 text-sm leading-6 text-muted-foreground">Stokfella rounds and loans are gain-side tools. They are not available for burial societies or community funeral groups.</p></div>
      ) : (
        <>
          {canManage && (
            <div className="grid grid-cols-2 gap-3">
              <Button className="h-12 rounded-xl" onClick={() => openDialog('create')}><Plus className="mr-2 h-4 w-4" />Create round</Button>
              <Button variant="outline" className="h-12 rounded-xl" disabled={committee.isLoading || Boolean(committee.errors.members) || activeMembers.length === 0} onClick={() => openDialog('payout')}><HandCoins className="mr-2 h-4 w-4" />Pay out savings</Button>
            </div>
          )}
          {notice && <p role="status" className="mt-4 flex gap-2 rounded-2xl bg-success/10 p-4 text-sm"><CheckCircle2 className="h-5 w-5 shrink-0 text-success" />{notice}</p>}
          {stokfella.isLoading || (canManage && committee.isLoading) ? (
            <div className="mt-6 space-y-3" aria-busy="true"><Skeleton className="h-32 rounded-2xl" /><Skeleton className="h-32 rounded-2xl" /></div>
          ) : stokfella.errors.rounds ? (
            <div className="mt-6"><ErrorBox message={stokfella.errors.rounds.message} onRetry={() => void retry()} /></div>
          ) : (
            <section className="mt-6" aria-labelledby="round-list-title">
              <h2 id="round-list-title" className="text-sm font-bold uppercase tracking-wider text-muted-foreground">All rounds</h2>
              {stokfella.rounds.length === 0 ? (
                <div className="mt-3 rounded-2xl border border-dashed p-6 text-center"><RefreshCcw className="mx-auto h-7 w-7 text-muted-foreground" /><p className="mt-3 font-semibold">No rounds yet</p><p className="mt-1 text-sm leading-6 text-muted-foreground">{canManage ? 'Create the first cash pool or rotating round when the group is ready.' : 'A treasurer or vice-treasurer will create the first round.'}</p></div>
              ) : (
                <ul className="mt-3 space-y-3">
                  {stokfella.rounds.map((round) => (
                    <li key={round.id} className="rounded-2xl bg-card p-5 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0"><p className="text-xs font-semibold text-muted-foreground">{ROUND_KIND_LABELS[round.kind]}</p><h3 className="mt-1 break-words text-lg font-extrabold">{round.name}</h3></div>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${round.status === 'open' ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}`}>{round.status === 'open' ? 'Open' : 'Closed'}</span>
                      </div>
                      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                        <div><dt className="text-muted-foreground">Per member</dt><dd className="mt-0.5 font-semibold">{formatMoney(round.amount_minor, currency)}</dd></div>
                        <div><dt className="text-muted-foreground">Purpose</dt><dd className="mt-0.5 break-words font-semibold capitalize">{round.purpose}</dd></div>
                        <div><dt className="text-muted-foreground">Frequency</dt><dd className="mt-0.5 font-semibold capitalize">{round.frequency}</dd></div>
                      </dl>
                      {canManage && round.status === 'open' && <Button variant="outline" size="sm" className="mt-4 rounded-xl" onClick={() => { setNotice(null); setClosingRound(round); }}>Close round</Button>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          {canManage && committee.errors.members && <div className="mt-4"><ErrorBox message={committee.errors.members.message} /></div>}
          {canManage && !committee.isLoading && activeMembers.length === 0 && <p className="mt-4 text-sm text-muted-foreground">Add an active member before recording a savings payout.</p>}
          {canManage && organizationId && (
            <>
              <CreateRoundDialog open={dialog === 'create'} organizationId={organizationId} currency={currency} onClose={() => setDialog(null)} onCreate={stokfella.createRound} onDone={(name) => { setDialog(null); setNotice(`${name} created.`); }} />
              <PayoutDialog open={dialog === 'payout'} organizationId={organizationId} currency={currency} members={activeMembers} rounds={stokfella.rounds} onClose={() => setDialog(null)} onDisburse={stokfella.disburse} onDone={(receipt, name) => { setDialog(null); setNotice(`Payout to ${name} recorded. Receipt ${receipt}.`); }} />
              <CloseRoundDialog round={closingRound} onClose={() => setClosingRound(null)} onCloseRound={stokfella.closeRound} onDone={(name) => { setClosingRound(null); setNotice(`${name} closed.`); }} />
            </>
          )}
        </>
      )}
    </GainPageFrame>
  );
}
