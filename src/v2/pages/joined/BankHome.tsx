import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, FileText, HeartHandshake, Users, HandCoins, WalletCards, RefreshCcw, CheckCircle2, AlertTriangle, UserPlus, Copy, Check, Loader2, ChevronDown, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBox } from '@/v2/components/Shell';
import { useShell, useGroupsSummary } from '@/v2/lib/shell/useShell';
import { useOnboarding } from '@/v2/lib/onboarding/useOnboarding';
import { buildChecklist } from '@/v2/pages/onboarding/checklist';
import { ROLE_LABELS } from '@/v2/lib/types';
import type { PoolPageState } from '@/v2/pages/pool/usePoolPage';
import { formatMoney, formatDate } from '@/v2/pages/pool/pool-utils';
import { GroupCards } from './GroupCards';
import { ActivityFeed } from './ActivityFeed';
import { joinedPath, paymentPaused } from './navigation';

export function BankHome({ page }: { page: PoolPageState }) {
  const summaries = useGroupsSummary();
  const shell = useShell(page.ready ? page.membership?.organization_id : undefined);
  const onboarding = useOnboarding(page.ready ? page.membership?.organization_id : undefined);
  const [setupOpen, setSetupOpen] = useState(false);
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [inviteError, setInviteError] = useState('');
  const [copied, setCopied] = useState(false);
  const m = page.membership;
  if (!m) return null;
  const org = m.organization;
  const base = `/app/${org.id}`;
  const summary = summaries.data?.find((s) => s.organization_id === org.id);
  const paused = summary ? paymentPaused(org.template, summary.catch_up_freeze, summary.weeks_behind) : false;
  const steps = onboarding.setup ? buildChecklist(onboarding.setup, m.role) : [];
  const remaining = steps.filter((s) => !s.done);
  const canInvite = m.role === 'owner' || m.role === 'treasurer';
  const invite = async () => { if (busy) return; setBusy(true); setInviteError(''); try { setToken(await page.createInvitation({ organizationId: org.id, role: 'member' })); } catch (e) { setInviteError(e instanceof Error ? e.message : 'Unable to create a code.'); } finally { setBusy(false); } };
  const copy = async () => { try { await navigator.clipboard.writeText(token); setCopied(true); } catch { setInviteError('Unable to copy. Select the code to copy it.'); } };
  const actions = org.template === 'village_funeral' ? [
    { label: 'Collections', to: `${base}/funeral`, Icon: HeartHandshake }, { label: 'Register', to: `${base}/register`, Icon: Users }, { label: 'Activity', to: joinedPath(org.id, 'activity'), Icon: WalletCards }, { label: 'Rules', to: `${base}/documents`, Icon: FileText },
  ] : [
    { label: org.template === 'burial_society' ? 'Pay subs' : 'Contribute', to: `${base}/contribute`, Icon: HandCoins, disabled: paused }, { label: 'Statement', to: `${joinedPath(org.id, 'activity')}&tab=statements`, Icon: WalletCards }, { label: org.template === 'burial_society' ? 'Claims' : 'Rounds', to: `${base}/${org.template === 'burial_society' ? 'funeral' : 'stokfella'}`, Icon: org.template === 'burial_society' ? HeartHandshake : RefreshCcw }, { label: 'Rules', to: `${base}/documents`, Icon: FileText },
  ];
  return <>
    <div className="mb-6 flex items-center justify-between gap-3"><div className="min-w-0"><p className="text-xs text-muted-foreground">{ROLE_LABELS[m.role]}</p><h1 className="mt-1 break-words text-2xl font-extrabold">Hello, {m.display_name.split(' ')[0]}</h1></div><Button asChild variant="outline" size="icon" className="h-11 w-11 shrink-0 rounded-full"><Link to={joinedPath(org.id, 'activity')} aria-label="Open activity"><Bell /></Link></Button></div>
    <GroupCards />
    <div className="mt-5 flex items-center gap-2 text-xs"><span className="h-2 w-2 shrink-0 rounded-full bg-accent" /><p className="truncate font-semibold">{org.name}</p><span className="ml-auto shrink-0 text-muted-foreground">Selected group</span></div>
    {summary && org.template !== 'village_funeral' && <div className={`mt-4 flex items-center gap-3 border-l-4 p-4 ${summary.weeks_behind > 0 ? 'border-warning bg-warning/10' : 'border-success bg-success/5'}`}>
      {summary.weeks_behind > 0 ? <AlertTriangle className="h-5 w-5 shrink-0 text-warning" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />}<div className="min-w-0 flex-1"><p className="text-sm font-semibold">{summary.weeks_behind > 0 ? `${summary.weeks_behind} weeks to catch up` : paused ? 'Your contributions are paused' : 'You’re up to date'}</p><p className="mt-1 text-xs text-muted-foreground">{summary.weeks_behind > 0 ? 'Your missed contributions, oldest first.' : paused ? 'Your treasurer has opened a catch-up period.' : 'View your statement and recorded contributions.'}</p></div><Button asChild variant="ghost" size="icon"><Link to={joinedPath(org.id, 'activity')} aria-label="View contribution standing"><ArrowRight /></Link></Button>
    </div>}
    <section className="mt-6" aria-labelledby="actions-title"><h2 id="actions-title" className="text-base font-bold">Quick actions</h2><div className="mt-3 grid grid-cols-4 gap-2 sm:gap-4">{actions.map(({ label, to, Icon, ...action }) => <Button key={label} asChild={!action.disabled} disabled={action.disabled} variant="ghost" className="h-24 min-w-0 flex-col gap-3 whitespace-normal rounded-2xl border border-border bg-card px-1 text-xs shadow-sm hover:bg-accent/10">{action.disabled ? <span className="flex flex-col items-center gap-3"><Icon className="text-muted-foreground" />{label}</span> : <Link to={to}><span className="grid h-9 w-9 place-items-center rounded-xl bg-accent/15 text-accent-foreground"><Icon /></span>{label}</Link>}</Button>)}</div></section>
    <div className="mt-6 grid gap-6 md:grid-cols-2">
      <section aria-labelledby="recent-heading"><div className="flex items-center justify-between"><h2 id="recent-heading" className="font-bold">Recent activity</h2><Button asChild variant="link" className="h-auto p-0 text-xs"><Link to={`${joinedPath(org.id, 'activity')}&tab=transactions`}>View all<ArrowRight /></Link></Button></div>{shell.activityLoading ? <Skeleton className="mt-4 h-40 rounded-2xl" /> : shell.errors.activity ? <div className="mt-3"><ErrorBox message={shell.errors.activity.message} /></div> : <ActivityFeed rows={shell.activity.slice(0, 4)} currency={org.currency} page={page} />}</section>
      <section>
        {org.template === 'contribution_pool' && !page.pool.isLoading && !page.pool.errors.statement && page.pool.statement.loan_status && <div className="mb-5 border-b border-border pb-5"><h2 className="font-bold">My loan</h2><dl className="mt-3 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-muted-foreground">Principal owed</dt><dd className="mt-1 font-bold">{formatMoney(page.pool.statement.principal_outstanding_minor, org.currency)}</dd></div><div><dt className="text-muted-foreground">Interest owed</dt><dd className="mt-1 font-bold">{formatMoney(page.pool.statement.interest_outstanding_minor, org.currency)}</dd></div></dl>{page.pool.statement.loan_due_on && <p className={`mt-3 text-xs ${page.pool.statement.loan_is_overdue ? 'text-destructive' : 'text-muted-foreground'}`}>Due {formatDate(page.pool.statement.loan_due_on)}{page.pool.statement.loan_is_overdue ? ' · Overdue' : ''}</p>}</div>}
        {(remaining.length > 0 || canInvite) && <section id="invite-members" className="scroll-mt-24 border-y border-border"><Button variant="ghost" onClick={() => setSetupOpen(!setupOpen)} aria-expanded={setupOpen} className="h-14 w-full justify-between px-0 font-bold">{remaining.length ? 'Group setup' : 'Invite members'}<ChevronDown /></Button>{setupOpen && <div className="pb-5"><ul className="divide-y divide-border">{remaining.map((step) => <li key={step.key} className="py-3">{step.canAct ? <Link to={step.target.startsWith('#') ? step.target : `${base}/${step.target}`} className="flex items-center justify-between gap-3 text-sm font-semibold">{step.label}<ArrowRight className="h-4 w-4" /></Link> : <p className="text-sm text-muted-foreground">{step.label} · Waiting for committee</p>}</li>)}</ul>{canInvite && <><Button variant="outline" onClick={() => void invite()} disabled={busy} className="mt-3 h-11 w-full rounded-xl">{busy ? <Loader2 className="animate-spin" /> : <UserPlus />}{token ? 'Create another join code' : 'Create join code'}</Button>{token && <div className="mt-3 flex items-center gap-2 rounded-xl bg-muted p-3"><code className="min-w-0 flex-1 break-all text-xs">{token}</code><Button variant="ghost" size="icon" onClick={() => void copy()} aria-label="Copy join code">{copied ? <Check /> : <Copy />}</Button></div>}</>}{inviteError && <p role="alert" className="mt-3 text-sm text-destructive">{inviteError}</p>}</div>}</section>}
        <Button asChild variant="ghost" className="mt-4 h-auto min-h-14 w-full justify-start rounded-none px-0"><Link to={joinedPath(org.id, 'more')}><ShieldCheck className="mr-1 text-muted-foreground" /><span className="flex-1 text-left">About your group & its rules</span><ArrowRight /></Link></Button>
      </section>
    </div>
  </>;
}
