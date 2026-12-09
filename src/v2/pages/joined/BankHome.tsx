import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, ChevronRight, FileText, HeartHandshake, Users, HandCoins, WalletCards, RefreshCcw, History, AlertTriangle, CheckCircle2, UserPlus, Copy, Check, Loader2, ChevronDown, ShieldCheck, Landmark, Info, BookOpen, ScrollText, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBox } from '@/v2/components/Shell';
import { useShell, useGroupsSummary } from '@/v2/lib/shell/useShell';
import { useOnboarding } from '@/v2/lib/onboarding/useOnboarding';
import { buildChecklist } from '@/v2/pages/onboarding/checklist';
import { ROLE_LABELS } from '@/v2/lib/types';
import { isCommitteeRole } from '@/v2/pages/committee/committee-utils';
import type { PoolPageState } from '@/v2/pages/pool/usePoolPage';
import { formatMoney, formatDate } from '@/v2/pages/pool/pool-utils';
import { GroupCards } from './GroupCards';
import { ActivityFeed } from './ActivityFeed';
import { joinedPath, paymentPaused, productName } from './navigation';

type Tile = { label: string; to: string; Icon: LucideIcon; disabled?: boolean };
type Row = Tile & { detail: string };

function ActionRow({ to, Icon, label, detail, tone }: Row & { tone: 'gold' | 'navy' }) {
  return <Link to={to} className={`flex min-h-20 items-center gap-4 rounded-2xl p-4 shadow-md transition-transform active:scale-[0.99] ${tone === 'gold' ? 'bg-gradient-to-r from-accent to-warning text-accent-foreground' : 'bg-gradient-to-r from-primary to-info/80 text-primary-foreground'}`}>
    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-card text-foreground"><Icon /></span>
    <span className="min-w-0 flex-1"><span className="block font-bold">{label}</span><span className="mt-0.5 block text-sm opacity-90">{detail}</span></span><ChevronRight className="shrink-0" />
  </Link>;
}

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
  const activity = joinedPath(org.id, 'activity');
  const statement = `${activity}&tab=statements`;
  const history = `${activity}&tab=transactions`;
  const summary = summaries.data?.find((s) => s.organization_id === org.id);
  const paused = summary ? paymentPaused(org.template, summary.catch_up_freeze, summary.weeks_behind) : false;
  const steps = onboarding.setup ? buildChecklist(onboarding.setup, m.role) : [];
  const remaining = steps.filter((s) => !s.done);
  const canInvite = m.role === 'owner' || m.role === 'treasurer';
  const committee = isCommitteeRole(m.role);
  const initials = m.display_name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || 'D';
  const invite = async () => { if (busy) return; setBusy(true); setInviteError(''); try { setToken(await page.createInvitation({ organizationId: org.id, role: 'member' })); } catch (e) { setInviteError(e instanceof Error ? e.message : 'Unable to create a code.'); } finally { setBusy(false); } };
  const copy = async () => { try { await navigator.clipboard.writeText(token); setCopied(true); } catch { setInviteError('Unable to copy. Select the code to copy it.'); } };

  const once = org.template === 'village_funeral';
  const burial = org.template === 'burial_society';
  const primary: Row = once
    ? { label: 'Contribute to a collection', detail: 'See open collections and record your share', to: `${base}/funeral`, Icon: HeartHandshake }
    : { label: burial ? 'Pay my subs' : 'Make a contribution', detail: paused ? 'Paused — your treasurer opened a catch-up period' : 'Upload a deposit slip or tell us you paid cash', to: paused ? statement : `${base}/contribute`, Icon: HandCoins };
  const balances: Row = { label: once ? 'View my contributions' : 'View my statement', detail: once ? 'Every collection you contributed to' : burial ? 'Subs paid, cover and anything missed' : 'Savings, payments and loan in one place', to: statement, Icon: WalletCards };
  const tiles: Tile[] = once ? [
    { label: 'Collections', to: `${base}/funeral`, Icon: HeartHandshake }, { label: 'Register', to: `${base}/register`, Icon: Users },
    { label: 'My slips', to: history, Icon: ScrollText }, { label: 'History', to: history, Icon: History },
    { label: 'Statement', to: statement, Icon: WalletCards }, { label: 'Rules', to: `${base}/documents`, Icon: FileText },
    { label: 'Notices', to: `${base}/documents`, Icon: BookOpen }, { label: 'About', to: joinedPath(org.id, 'more'), Icon: Info },
  ] : burial ? [
    { label: 'Pay subs', to: `${base}/contribute`, Icon: HandCoins, disabled: paused }, { label: 'Statement', to: statement, Icon: WalletCards },
    { label: 'Claims', to: `${base}/funeral`, Icon: HeartHandshake }, { label: 'Register', to: `${base}/register`, Icon: Users },
    { label: 'Catch up', to: statement, Icon: AlertTriangle }, { label: 'History', to: history, Icon: History },
    { label: 'Constitution', to: `${base}/documents`, Icon: FileText }, { label: 'About', to: joinedPath(org.id, 'more'), Icon: Info },
  ] : [
    { label: 'Contribute', to: `${base}/contribute`, Icon: HandCoins, disabled: paused }, { label: 'Statement', to: statement, Icon: WalletCards },
    { label: 'Rounds', to: `${base}/stokfella`, Icon: RefreshCcw }, { label: 'Loans', to: `${base}/loans`, Icon: Landmark },
    { label: 'Catch up', to: statement, Icon: AlertTriangle }, { label: 'Register', to: `${base}/register`, Icon: Users },
    { label: 'History', to: history, Icon: History }, { label: 'Rules', to: `${base}/documents`, Icon: FileText },
  ];
  const rows: Row[] = [
    { label: once ? 'Collections & handover' : burial ? 'Claims & cover' : 'Rounds & payouts', detail: once ? 'Open collections and where the money went' : burial ? 'Your cover and how a claim works' : 'Your rounds and when you get paid', to: once || burial ? `${base}/funeral` : `${base}/stokfella`, Icon: once || burial ? HeartHandshake : RefreshCcw },
    ...(org.template === 'contribution_pool' ? [{ label: 'Loans & repayments', detail: 'Your loan, repayments and what is still owed', to: `${base}/loans`, Icon: Landmark }] : []),
    { label: burial ? 'Constitution & rules' : 'Group rules', detail: 'Amounts, due dates and what the group agreed', to: `${base}/documents`, Icon: FileText },
    { label: 'Members register', detail: once ? 'The permanent roster for every collection' : 'Who is in the group and their standing', to: `${base}/register`, Icon: Users },
    ...(committee ? [{ label: 'Society office', detail: 'Register, slips to verify and the books', to: `${base}/officers`, Icon: ShieldCheck }] : []),
  ];

  return <div className="space-y-5">
    <Link to={joinedPath(org.id, 'more')} className="flex items-center gap-3 rounded-2xl py-1">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-primary text-lg font-bold text-primary-foreground">{initials}</span>
      <span className="min-w-0 flex-1"><span className="block truncate text-lg font-bold text-primary">Welcome, {m.display_name}</span><span className="mt-1 inline-flex rounded-md bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">{ROLE_LABELS[m.role]} · {productName(org.template)}</span></span>
      <ChevronRight className="shrink-0 text-muted-foreground" />
    </Link>
    <div className="flex justify-end -mt-2"><Button asChild variant="ghost" size="sm" className="rounded-full"><Link to={history} aria-label="Open activity"><Bell />Activity</Link></Button></div>

    <GroupCards />

    {summary && !once && summary.weeks_behind > 0 && <Link to={statement} className="flex items-center gap-3 rounded-2xl border-l-4 border-warning bg-warning/10 p-4">
      <AlertTriangle className="h-5 w-5 shrink-0 text-warning" /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{summary.weeks_behind} weeks to catch up</span><span className="mt-1 block text-xs text-muted-foreground">Tap to see your missed weeks, oldest first.</span></span><ChevronRight className="shrink-0" />
    </Link>}
    {summary && !once && summary.weeks_behind === 0 && <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2 className="h-4 w-4" />{paused ? 'Contributions paused for catch-up' : 'You’re up to date'}</p>}

    <ActionRow {...primary} tone="gold" />
    <ActionRow {...balances} tone="navy" />

    <section aria-labelledby="actions-title"><h2 id="actions-title" className="text-base font-semibold text-muted-foreground">What would you like to do?</h2>
      <div className="mt-3 grid grid-cols-4 gap-x-2 gap-y-4">{tiles.map(({ label, to, Icon, disabled }) => {
        const inner = <><span className={`grid h-16 w-16 place-items-center rounded-2xl ${disabled ? 'bg-muted text-muted-foreground' : 'bg-secondary text-primary'}`}><Icon className="h-7 w-7" /></span><span className="text-center text-xs leading-tight">{label}</span></>;
        return disabled ? <span key={label} aria-disabled className="flex flex-col items-center gap-2 opacity-60">{inner}</span> : <Link key={label} to={to} className="flex flex-col items-center gap-2 rounded-2xl text-foreground">{inner}</Link>;
      })}</div>
    </section>

    <section className="space-y-3" aria-label="Services">{rows.map(({ label, detail, to, Icon }) => <Link key={label} to={to} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary"><Icon /></span>
      <span className="min-w-0 flex-1"><span className="block font-semibold text-primary">{label}</span><span className="mt-0.5 block text-sm text-muted-foreground">{detail}</span></span><ChevronRight className="shrink-0 text-muted-foreground" />
    </Link>)}</section>

    {org.template === 'contribution_pool' && !page.pool.isLoading && !page.pool.errors.statement && page.pool.statement.loan_status && <Link to={`${base}/loans`} className="block rounded-2xl border border-border bg-card p-4 shadow-sm"><div className="flex items-center justify-between"><h2 className="font-bold">My loan</h2><ChevronRight className="text-muted-foreground" /></div><dl className="mt-3 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-muted-foreground">Principal owed</dt><dd className="mt-1 font-bold">{formatMoney(page.pool.statement.principal_outstanding_minor, org.currency)}</dd></div><div><dt className="text-muted-foreground">Interest owed</dt><dd className="mt-1 font-bold">{formatMoney(page.pool.statement.interest_outstanding_minor, org.currency)}</dd></div></dl>{page.pool.statement.loan_due_on && <p className={`mt-3 text-xs ${page.pool.statement.loan_is_overdue ? 'text-destructive' : 'text-muted-foreground'}`}>Due {formatDate(page.pool.statement.loan_due_on)}{page.pool.statement.loan_is_overdue ? ' · Overdue' : ''}</p>}</Link>}

    <section aria-labelledby="recent-heading"><div className="flex items-center justify-between"><h2 id="recent-heading" className="font-bold">Recent activity</h2><Button asChild variant="link" className="h-auto p-0 text-xs"><Link to={history}>View all<ArrowRight /></Link></Button></div>{shell.activityLoading ? <Skeleton className="mt-4 h-40 rounded-2xl" /> : shell.errors.activity ? <div className="mt-3"><ErrorBox message={shell.errors.activity.message} /></div> : <ActivityFeed rows={shell.activity.slice(0, 4)} currency={org.currency} page={page} />}</section>

    {(remaining.length > 0 || canInvite) && <section id="invite-members" className="scroll-mt-24 rounded-2xl border border-border bg-card px-4"><Button variant="ghost" onClick={() => setSetupOpen(!setupOpen)} aria-expanded={setupOpen} className="h-14 w-full justify-between px-0 font-bold">{remaining.length ? 'Group setup' : 'Invite members'}<ChevronDown /></Button>{setupOpen && <div className="pb-5"><ul className="divide-y divide-border">{remaining.map((step) => <li key={step.key} className="py-3">{step.canAct ? <Link to={step.target.startsWith('#') ? step.target : `${base}/${step.target}`} className="flex items-center justify-between gap-3 text-sm font-semibold">{step.label}<ArrowRight className="h-4 w-4" /></Link> : <p className="text-sm text-muted-foreground">{step.label} · Waiting for committee</p>}</li>)}</ul>{canInvite && <><Button variant="outline" onClick={() => void invite()} disabled={busy} className="mt-3 h-11 w-full rounded-xl">{busy ? <Loader2 className="animate-spin" /> : <UserPlus />}{token ? 'Create another join code' : 'Create join code'}</Button>{token && <div className="mt-3 flex items-center gap-2 rounded-xl bg-muted p-3"><code className="min-w-0 flex-1 break-all text-xs">{token}</code><Button variant="ghost" size="icon" onClick={() => void copy()} aria-label="Copy join code">{copied ? <Check /> : <Copy />}</Button></div>}</>}{inviteError && <p role="alert" className="mt-3 text-sm text-destructive">{inviteError}</p>}</div>}</section>}
  </div>;
}
