import { Link, NavLink, useSearchParams } from 'react-router-dom';
import { AlertTriangle, BarChart3, ChevronRight, HandCoins, HeartHandshake, Loader2, Lock, ShieldCheck, Unlock, Users, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BackLink } from '@/v2/components/BackLink';
import { ErrorBox, Shell } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import { ROLE_LABELS } from '@/v2/lib/types';
import { useShell } from '@/v2/lib/shell/useShell';
import { canManageMembership, isCommitteeRole } from '@/v2/pages/committee/committee-utils';
import { canVerifyPayments, formatMoney } from '@/v2/pages/pool/pool-utils';
import { usePoolPage } from '@/v2/pages/pool/usePoolPage';

const TABS = [
  { id: 'today', label: 'Today' },
  { id: 'statements', label: 'Statements' },
  { id: 'books', label: 'Books' },
] as const;
type Tab = (typeof TABS)[number]['id'];

export default function Officers() {
  const page = usePoolPage();
  const { membership } = page;
  const allowed = membership ? isCommitteeRole(membership.role) : false;
  const shell = useShell(allowed && page.ready ? membership?.organization_id : undefined);
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.id === params.get('tab'))?.id ?? 'today') as Tab;
  const [freezeError, setFreezeError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const currency = membership?.organization.currency ?? 'ZAR';
  const money = (v: number) => formatMoney(v, currency);
  const base = membership ? `/app/${membership.organization_id}` : '/app';
  const moneyOfficer = membership ? canVerifyPayments(membership.role) : false;
  const o = shell.overview;

  const toggleFreeze = async () => {
    if (busy) return;
    setBusy(true); setFreezeError(null);
    try { await shell.setCatchUpFreeze(!o.catch_up_freeze); }
    catch (e) { setFreezeError(friendlyError(e instanceof Error ? e.message : String(e))); }
    finally { setTimeout(() => setBusy(false), 500); }
  };

  const tile = (to: string, label: string, detail: string, Icon: typeof Users, alert = false) => (
    <Link key={label} to={to} className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-transparent transition hover:ring-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${alert ? 'bg-destructive/10 text-destructive' : 'bg-primary text-accent'}`}><Icon className="h-5 w-5" aria-hidden="true" /></span>
      <span className="min-w-0 flex-1"><span className="block font-semibold">{label}</span><span className="mt-0.5 block text-sm text-muted-foreground">{detail}</span></span>
      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );

  return (
    <Shell back={<BackLink to={base} label={membership?.organization.name ?? 'Your groups'} />}>
      {page.isResolving ? (
        <div aria-busy="true"><Skeleton className="h-9 w-48" /><Skeleton className="mt-6 h-40 rounded-2xl" /></div>
      ) : page.error ? (
        <ErrorBox message={page.error.message} onRetry={() => void page.refresh()} />
      ) : !membership ? (
        <div className="rounded-2xl bg-card p-6 text-center shadow-sm"><p className="font-semibold">Group not found</p><p className="mt-1 text-sm text-muted-foreground">You’re not a member of this group, or it no longer exists.</p><NavLink to="/app" className="mt-3 inline-block text-sm font-semibold underline">Back to your groups</NavLink></div>
      ) : !allowed ? (
        <div className="rounded-2xl bg-card p-6 shadow-sm"><p className="font-semibold">Committee only</p><p className="mt-1 text-sm leading-6 text-muted-foreground">The society office is for committee officers. Your own statement is on the group home.</p></div>
      ) : (
        <>
          <header className="rounded-2xl bg-primary p-5 text-primary-foreground shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-accent">Society office · {ROLE_LABELS[membership.role]}</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{membership.organization.name}</h1>
            {shell.errors.overview ? (
              <div className="mt-4"><ErrorBox message={shell.errors.overview.message} /></div>
            ) : shell.isLoading ? (
              <Skeleton className="mt-4 h-24 rounded-xl bg-primary-foreground/10" />
            ) : (
              <dl className="mt-4 grid grid-cols-2 gap-3">
                {[
                  ['Collected this cycle', money(o.collected_this_cycle_minor)],
                  ['Total arrears', money(o.arrears_total_minor)],
                  ['Slips to verify', String(o.verify_queue)],
                  ['Open events', String(o.open_events)],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-primary-foreground/10 p-3"><dt className="text-[11px] font-semibold uppercase tracking-wide opacity-80">{k}</dt><dd className="mt-1 text-lg font-extrabold">{v}</dd></div>
                ))}
              </dl>
            )}
          </header>

          <nav aria-label="Office section" className="mt-5 grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1">
            {TABS.map((t) => (
              <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setParams({ tab: t.id }, { replace: true })}
                className={`min-h-11 rounded-xl px-2 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tab === t.id ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-card'}`}>{t.label}</button>
            ))}
          </nav>

          <section className="mt-5">
            {tab === 'today' ? (
              <div className="grid gap-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Action queues</h2>
                {moneyOfficer && tile(`${base}/verify`, 'Verify deposit slips', o.verify_queue > 0 ? `${o.verify_queue} waiting for you` : 'Nothing waiting', ShieldCheck, o.verify_queue > 0)}
                {tile(`${base}/reports?tab=arrears`, 'Missed payments', o.arrears_total_minor > 0 ? `${money(o.arrears_total_minor)} behind — by line, with WhatsApp list` : 'Everyone is up to date', AlertTriangle, o.arrears_total_minor > 0)}
                {tile(`${base}/funeral`, 'Claims & events', o.open_events > 0 ? `${o.open_events} open` : 'No open events', HeartHandshake)}
                <h2 className="mt-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">Run the society</h2>
                {tile(`${base}/register`, 'Member register', moneyOfficer ? 'The paper sheet ✅ ❌ — 🅾️ · record cash' : 'The paper sheet ✅ ❌ — 🅾️', Users)}
                {canManageMembership(membership.role) && tile(`${base}/members`, 'Members & committee', 'Join requests, roles and suspensions', UsersRound)}
                {moneyOfficer && tile(`${base}/contribute`, 'Record a contribution', 'Subs paid by bank, mobile money or cash', HandCoins)}

                <div className="mt-3 rounded-2xl bg-card p-4 shadow-sm">
                  <div className="flex items-start gap-3">
                    {o.catch_up_freeze ? <Lock className="mt-0.5 h-5 w-5 text-destructive" aria-hidden="true" /> : <Unlock className="mt-0.5 h-5 w-5 text-muted-foreground" aria-hidden="true" />}
                    <div className="flex-1">
                      <p className="font-semibold">Catch-up freeze {o.catch_up_freeze ? 'is on' : 'is off'}</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">When on, up-to-date members pause while members who are behind fill their missed weeks oldest first.</p>
                    </div>
                  </div>
                  {moneyOfficer ? (
                    <Button variant={o.catch_up_freeze ? 'outline' : 'default'} className="mt-3 h-11 w-full rounded-xl" disabled={busy || shell.isLoading} onClick={() => void toggleFreeze()}>
                      {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{o.catch_up_freeze ? 'Turn freeze off' : 'Turn freeze on'}
                    </Button>
                  ) : <p className="mt-3 text-xs text-muted-foreground">Only the treasurer can change this.</p>}
                  {freezeError && <p role="alert" className="mt-2 text-sm text-destructive">{freezeError}</p>}
                </div>
              </div>
            ) : tab === 'statements' ? (
              shell.errors.statement ? <ErrorBox message={shell.errors.statement.message} /> : shell.isLoading ? (
                <div className="space-y-2" aria-busy="true"><Skeleton className="h-16 rounded-2xl" /><Skeleton className="h-16 rounded-2xl" /></div>
              ) : shell.statement.length === 0 ? (
                <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">No members on the books yet.</p>
              ) : (
                <>
                  <p className="mb-3 text-xs leading-5 text-muted-foreground">Every member’s statement, worked out by the server from the ledger. Read-only.</p>
                  <ul className="divide-y overflow-hidden rounded-2xl bg-card shadow-sm">
                    {shell.statement.map((r) => (
                      <li key={r.member_id} className="p-4">
                        <div className="flex items-baseline justify-between gap-3"><p className="truncate font-semibold">{r.display_name}</p><p className="shrink-0 font-extrabold">{money(r.savings_minor)}</p></div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{r.line_name || 'No line'} · In {money(r.contributions_minor)} · Out {money(r.payouts_minor)}</p>
                      </li>
                    ))}
                  </ul>
                </>
              )
            ) : (
              <div className="grid gap-3">
                {[
                  ['trial', 'Trial balance', 'Every account, debits and credits'],
                  ['cash', 'Cash book', 'Money in and out of cash and bank'],
                  ['loans', 'Loan book', 'Loans outstanding, principal and interest'],
                  ['arrears', 'Defaults register', 'Missed cycles by line'],
                  ['audit', 'Audit trail', 'Who did what, and when'],
                ].map(([id, label, detail]) => tile(`${base}/reports?tab=${id}`, label, detail, BarChart3))}
              </div>
            )}
          </section>
        </>
      )}
    </Shell>
  );
}
