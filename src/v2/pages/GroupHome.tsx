import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check, ChevronRight, Loader2, UserPlus, CalendarRange, HandCoins, ShieldCheck, WalletCards, Users, MapPin, UsersRound, HeartHandshake, FileText, CheckCircle2, Circle, RefreshCcw, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Shell, ErrorBox } from '@/v2/components/Shell';
import { BackLink } from '@/v2/components/BackLink';
import { friendlyError } from '@/v2/components/countries';
import { ROLE_LABELS, TEMPLATE_LABELS } from '@/v2/lib/types';
import { canVerifyPayments } from '@/v2/pages/pool/pool-utils';
import { isCommitteeRole } from '@/v2/pages/committee/committee-utils';
import { usePoolPage } from '@/v2/pages/pool/usePoolPage';
import { useOnboarding } from '@/v2/lib/onboarding/useOnboarding';
import { buildChecklist } from '@/v2/pages/onboarding/checklist';

export default function GroupHome() {
  const page = usePoolPage();
  const { pool, membership, isResolving, error, refresh, createInvitation, retryPool } = page;
  const onboarding = useOnboarding(membership?.organization_id);
  const [token, setToken] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const canInvite = membership && (membership.role === 'owner' || membership.role === 'treasurer');

  const invite = async () => {
    if (!membership || inviting) return;
    setInviting(true);
    setInviteError(null);
    try {
      setToken(await createInvitation({ organizationId: membership.organization_id, role: 'member' }));
    } catch (err) {
      setInviteError(friendlyError((err as Error).message));
    } finally {
      setInviting(false);
    }
  };

  const copy = async () => {
    if (!token) return;
    try { await navigator.clipboard.writeText(token); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* user can select the text */ }
  };

  if (isResolving) return <Shell back={<BackLink />}><Skeleton className="h-32 rounded-2xl" /></Shell>;
  if (error) return <Shell back={<BackLink />}><ErrorBox message={error.message} onRetry={() => void refresh()} /></Shell>;
  if (!membership) {
    return (
      <Shell back={<BackLink />}>
        <div className="rounded-2xl bg-card p-6 text-center shadow-sm">
          <p className="font-semibold">Group not found</p>
          <p className="mt-1 text-sm text-muted-foreground">You're not a member of this group, or it no longer exists.</p>
          <Button asChild variant="outline" className="mt-4 rounded-xl"><Link to="/app">Back to your groups</Link></Button>
        </div>
      </Shell>
    );
  }

  const org = membership.organization;
  const steps = onboarding.setup ? buildChecklist(onboarding.setup, membership.role) : [];
  const allDone = steps.length > 0 && steps.every((x) => x.done);

  return (
    <Shell back={<BackLink />}>
      <section className="rounded-2xl bg-primary p-5 text-primary-foreground shadow-lg">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">{TEMPLATE_LABELS[org.template]}</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{org.name}</h1>
        <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
          <div><dt className="text-primary-foreground/60">Your role</dt><dd className="font-semibold">{ROLE_LABELS[membership.role]}</dd></div>
          <div><dt className="text-primary-foreground/60">Currency</dt><dd className="font-semibold">{org.currency}</dd></div>
          <div><dt className="text-primary-foreground/60">Country</dt><dd className="font-semibold">{org.country}</dd></div>
        </dl>
      </section>

      {!allDone && (
        <section className="mt-4" aria-labelledby="setup-title">
          <h2 id="setup-title" className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Get your group started</h2>
          {onboarding.isLoading ? (
            <div className="mt-3 space-y-3" aria-busy="true"><Skeleton className="h-20 rounded-2xl" /><Skeleton className="h-20 rounded-2xl" /></div>
          ) : onboarding.errors.setup ? (
            <div className="mt-3"><ErrorBox message={onboarding.errors.setup.message} /></div>
          ) : (
            <ol className="mt-3 grid gap-3">
              {steps.map((step, index) => {
                const Mark = step.done ? CheckCircle2 : Circle;
                const body = (
                  <>
                    <Mark className={`h-6 w-6 shrink-0 ${step.done ? 'text-emerald-600' : 'text-muted-foreground'}`} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-muted-foreground">Step {index + 1}{step.done ? ' · Done' : ''}</span>
                      <span className={`mt-0.5 block font-semibold ${step.done ? 'text-muted-foreground line-through' : ''}`}>{step.label}</span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">{step.canAct || step.done ? step.description : 'Waiting for the committee member responsible.'}</span>
                    </span>
                    {step.canAct && !step.done && <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />}
                  </>
                );
                const cls = 'flex items-center gap-4 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-transparent transition hover:ring-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
                return (
                  <li key={step.key}>
                    {!step.canAct || step.done ? <div className={cls}>{body}</div>
                      : step.target.startsWith('#') ? <a href={step.target} className={cls}>{body}</a>
                      : <Link to={`/app/${org.id}/${step.target}`} className={cls}>{body}</Link>}
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      )}

      {canInvite && (
        <section id="invite-members" aria-labelledby="invite-title" className="mt-4 scroll-mt-24 rounded-2xl bg-card p-5 shadow-sm">
          <h2 id="invite-title" className="font-semibold">Invite a member</h2>
          <p className="mt-1 text-sm text-muted-foreground">Each code works once and expires in 14 days. It's shown only now, so copy it before you leave.</p>
          {token ? (
            <div className="mt-4">
              <div className="flex items-center gap-2 rounded-xl bg-muted p-3">
                <code className="min-w-0 flex-1 break-all text-sm">{token}</code>
                <Button size="icon" variant="ghost" onClick={copy} aria-label="Copy code">{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}</Button>
              </div>
              <Button variant="outline" className="mt-3 h-11 w-full rounded-xl" onClick={invite} disabled={inviting}>
                {inviting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Make another code
              </Button>
            </div>
          ) : (
            <Button className="mt-4 h-11 w-full rounded-xl" onClick={invite} disabled={inviting}>
              {inviting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}Create join code
            </Button>
          )}
          {inviteError && <div className="mt-3"><ErrorBox message={inviteError} /></div>}
        </section>
      )}

      <section className="mt-6" aria-labelledby="village-modules">
        <h2 id="village-modules" className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Village society</h2>
        <div className="mt-3 grid gap-3">
          {[
            { label: 'Society office', description: 'Action queues, statements and the books for officers', to: 'officers', icon: ShieldCheck, visible: isCommitteeRole(membership.role) },
            { label: 'Village funeral', description: 'Open an event, collect by line and track the family fund', to: 'funeral', icon: HeartHandshake, visible: true },
            { label: 'Register', description: 'The line-by-line payment sheet — ✅ ❌ 🅾️', to: 'register', icon: Users, visible: true },
            { label: 'Village lines', description: 'Create sections and assign members', to: 'lines', icon: MapPin, visible: isCommitteeRole(membership.role) },
            { label: 'Constitution & rules', description: 'Group documents and contribution rules', to: 'documents', icon: FileText, visible: true },
            { label: 'Members & committee', description: 'Join requests, roles, suspension and privacy', to: 'members', icon: UsersRound, visible: isCommitteeRole(membership.role) },
            { label: 'Treasurer reports', description: 'Trial balance, cash book, loans and audit trail', to: 'reports', icon: BarChart3, visible: isCommitteeRole(membership.role) },
          ].filter((item) => item.visible).map(({ label, description, to, icon: Icon }) => (
            <Link key={to} to={`/app/${org.id}/${to}`} className="flex items-center gap-4 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-transparent transition hover:ring-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-accent"><Icon className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1"><span className="block font-semibold">{label}</span><span className="mt-0.5 block text-sm text-muted-foreground">{description}</span></span>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-6" aria-label="Group onboarding and contribution pool">
        {pool.isLoading ? (
          <div className="space-y-3" aria-busy="true"><Skeleton className="h-5 w-40" /><Skeleton className="h-24 rounded-2xl" /><Skeleton className="h-24 rounded-2xl" /></div>
        ) : pool.errors.cycles ? (
          <ErrorBox message={pool.errors.cycles.message} onRetry={() => void retryPool()} />
        ) : pool.cycles.length === 0 ? null : (
          <>
            <h2 id="pool-modules" className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Contribution pool</h2>
            <div className="mt-3 grid gap-3">
              {[
                { label: 'Contribution cycles', description: 'Open cycles and see due dates', to: 'cycles', icon: CalendarRange, visible: true },
                { label: 'Make a contribution', description: 'Submit a payment for verification', to: 'contribute', icon: HandCoins, visible: true },
                { label: 'Verify payments', description: 'Review member submissions', to: 'verify', icon: ShieldCheck, visible: canVerifyPayments(membership.role) },
                { label: 'My statement', description: 'Savings, credit, arrears, and contributions', to: 'statement', icon: WalletCards, visible: true },
                { label: 'Stokfella rounds', description: 'Rotating and cash-pool rounds, and savings payouts', to: 'stokfella', icon: RefreshCcw, visible: org.template === 'contribution_pool' },
                { label: 'Group loans', description: 'Loans against the pool and their repayments', to: 'loans', icon: HandCoins, visible: org.template === 'contribution_pool' },
              ].filter((item) => item.visible).map(({ label, description, to, icon: Icon }) => (
                <Link key={to} to={`/app/${org.id}/${to}`} className="flex items-center gap-4 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-transparent transition hover:ring-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-accent"><Icon className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1"><span className="block font-semibold">{label}</span><span className="mt-0.5 block text-sm text-muted-foreground">{description}</span></span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </Shell>
  );
}
