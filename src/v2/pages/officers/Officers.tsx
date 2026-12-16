import { Link, NavLink, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  ChevronRight,
  FileText,
  HandCoins,
  HeartHandshake,
  Landmark,
  Loader2,
  Lock,
  MapPinned,
  RefreshCcw,
  ShieldCheck,
  Unlock,
  Users,
  UsersRound,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BackLink } from '@/v2/components/BackLink';
import { ErrorBox, Shell } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import { ROLE_LABELS } from '@/v2/lib/types';
import type { OfficerOverview } from '@/v2/lib/shell/types';
import { useShell } from '@/v2/lib/shell/useShell';
import { canManageMembership, isCommitteeRole } from '@/v2/pages/committee/committee-utils';
import { canVerifyPayments, formatMoney } from '@/v2/pages/pool/pool-utils';
import { usePoolPage } from '@/v2/pages/pool/usePoolPage';
import { officeProfile, type OfficeMetricKey, type OfficeTileKey } from './office-profile';

const TABS = [
  { id: 'today', label: 'Today' },
  { id: 'statements', label: 'Statements' },
  { id: 'books', label: 'Books' },
] as const;
type Tab = (typeof TABS)[number]['id'];

/** Default tile names. A product profile may override any of these. */
const TILE_DEFAULTS: Record<OfficeTileKey, { label: string; Icon: typeof Users }> = {
  verify: { label: 'Verify deposit slips', Icon: ShieldCheck },
  arrears: { label: 'Missed payments', Icon: AlertTriangle },
  events: { label: 'Collections & events', Icon: HeartHandshake },
  register: { label: 'Member register', Icon: Users },
  members: { label: 'Members & committee', Icon: UsersRound },
  lines: { label: 'Village lines', Icon: MapPinned },
  contribute: { label: 'Record a contribution', Icon: HandCoins },
  cycles: { label: 'Contribution cycles', Icon: CalendarClock },
  stokfella: { label: 'Rounds & payouts', Icon: RefreshCcw },
  loans: { label: 'Loans & repayments', Icon: Landmark },
  documents: { label: 'Constitution & rules', Icon: FileText },
};

interface TileSpec {
  to: string;
  label: string;
  detail: string;
  Icon: typeof Users;
  alert?: boolean;
}

/** Every figure here is read straight from the officer summary — nothing is added up here. */
const tileSpec = (
  key: OfficeTileKey,
  base: string,
  o: OfficerOverview,
  money: (v: number) => string,
  label: string,
): TileSpec => {
  switch (key) {
    case 'verify':
      return {
        to: `${base}/verify`,
        label,
        detail: o.verify_queue > 0 ? `${o.verify_queue} waiting for you` : 'Nothing waiting',
        Icon: ShieldCheck,
        alert: o.verify_queue > 0,
      };
    case 'arrears':
      return {
        to: `${base}/reports?tab=arrears`,
        label,
        detail:
          o.arrears_total_minor > 0
            ? `${money(o.arrears_total_minor)} behind — by line, with WhatsApp list`
            : 'Everyone is up to date',
        Icon: AlertTriangle,
        alert: o.arrears_total_minor > 0,
      };
    case 'events':
      return {
        to: `${base}/funeral`,
        label,
        detail: o.open_events > 0 ? `${o.open_events} open` : 'None open right now',
        Icon: HeartHandshake,
      };
    case 'register':
      return { to: `${base}/register`, label, detail: 'The paper sheet ✅ ❌ — 🅾️', Icon: Users };
    case 'members':
      return { to: `${base}/members`, label, detail: 'Join requests, roles and suspensions', Icon: UsersRound };
    case 'lines':
      return { to: `${base}/lines`, label, detail: 'Create lines and assign members, within your role', Icon: MapPinned };
    case 'cycles':
      return { to: `${base}/cycles`, label, detail: 'Open the next cycle and review contribution due dates', Icon: CalendarClock };
    case 'contribute':
      return { to: `${base}/contribute`, label, detail: 'Paid by bank, mobile money or cash', Icon: HandCoins };
    case 'stokfella':
      return { to: `${base}/stokfella`, label, detail: 'Rounds, member payouts and savings', Icon: RefreshCcw };
    case 'loans':
      return { to: `${base}/loans`, label, detail: 'Loans out, repayments and interest', Icon: Landmark };
    case 'documents':
      return { to: `${base}/documents`, label, detail: 'Constitution, rules and notices', Icon: FileText };
  }
};

const metricValue = (k: OfficeMetricKey, o: OfficerOverview, money: (v: number) => string) => {
  if (k === 'collected') return money(o.collected_this_cycle_minor);
  if (k === 'arrears') return money(o.arrears_total_minor);
  if (k === 'verify') return String(o.verify_queue);
  return String(o.open_events);
};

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
  const profile = officeProfile(membership?.organization.template ?? 'contribution_pool');
  const o = shell.overview;

  const toggleFreeze = async () => {
    if (busy) return;
    setBusy(true);
    setFreezeError(null);
    try {
      await shell.setCatchUpFreeze(!o.catch_up_freeze);
    } catch (e) {
      setFreezeError(friendlyError(e instanceof Error ? e.message : String(e)));
    } finally {
      setTimeout(() => setBusy(false), 500);
    }
  };

  /** Money and roster actions stay with the roles the database already allows. */
  const canOpenTile = (key: OfficeTileKey) => {
    if (!membership) return false;
    if (key === 'members') return canManageMembership(membership.role);
    if (key === 'verify' || key === 'contribute' || key === 'cycles') return moneyOfficer;
    return true;
  };

  const renderTile = (key: OfficeTileKey) => {
    const spec = tileSpec(
      key,
      base,
      o,
      money,
      profile.tileLabels[key] ?? TILE_DEFAULTS[key].label,
    );
    if (key === 'register' && membership?.organization.template === 'village_funeral') spec.detail = 'Permanent roster and per-event contributions';
    const Icon = spec.Icon;
    return (
      <Link
        key={key}
        to={spec.to}
        className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-transparent transition hover:ring-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
            spec.alert ? 'bg-destructive/10 text-destructive' : 'bg-primary text-accent'
          }`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{spec.label}</span>
          <span className="mt-0.5 block text-sm text-muted-foreground">{spec.detail}</span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
    );
  };

  const tile = (to: string, label: string, detail: string, Icon: typeof Users) => (
    <Link
      key={label}
      to={to}
      className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-transparent transition hover:ring-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-accent">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{detail}</span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );

  return (
    <Shell back={<BackLink to={base} label={membership?.organization.name ?? 'Your groups'} />}>
      {page.isResolving ? (
        <div aria-busy="true">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="mt-6 h-40 rounded-2xl" />
        </div>
      ) : page.error ? (
        <ErrorBox message={page.error.message} onRetry={() => void page.refresh()} />
      ) : !membership ? (
        <div className="rounded-2xl bg-card p-6 text-center shadow-sm">
          <p className="font-semibold">Group not found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            You’re not a member of this group, or it no longer exists.
          </p>
          <NavLink to="/app" className="mt-3 inline-block text-sm font-semibold underline">
            Back to your groups
          </NavLink>
        </div>
      ) : !allowed ? (
        <div className="rounded-2xl bg-card p-6 shadow-sm">
          <p className="font-semibold">Committee only</p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            The society office is for committee officers. Your own statement is on the group home.
          </p>
        </div>
      ) : (
        <>
          <header className="rounded-2xl bg-primary p-5 text-primary-foreground shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-accent">
              Society office · {profile.product} · {ROLE_LABELS[membership.role]}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{membership.organization.name}</h1>
            {shell.errors.overview ? (
              <div className="mt-4">
                <ErrorBox message={shell.errors.overview.message} />
              </div>
            ) : shell.overviewLoading ? (
              <Skeleton className="mt-4 h-24 rounded-xl bg-primary-foreground/10" />
            ) : (
              <dl className="mt-4 grid grid-cols-2 gap-3">
                {profile.metrics.map((k) => (
                  <div key={k} className="rounded-xl bg-primary-foreground/10 p-3">
                    <dt className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                      {profile.metricLabels[k]}
                    </dt>
                    <dd className="mt-1 text-lg font-extrabold">{metricValue(k, o, money)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </header>

          <nav aria-label="Office section" className="mt-5 grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1">
            {TABS.map((t) => (
              <Button
                variant="ghost"
                key={t.id}
                type="button"
                aria-pressed={tab === t.id}
                onClick={() => setParams({ tab: t.id }, { replace: true })}
                className={`min-h-11 rounded-xl px-2 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  tab === t.id ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-card'
                }`}
              >
                {t.label}
              </Button>
            ))}
          </nav>

          <section className="mt-5">
            {tab === 'today' ? (
              <div className="grid gap-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                  Action queues
                </h2>
                {profile.queues.filter(canOpenTile).map(renderTile)}
                <h2 className="mt-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                  {profile.runHeading}
                </h2>
                {profile.run.filter(canOpenTile).map(renderTile)}

                {profile.showFreeze && (
                  <div className="mt-3 rounded-2xl bg-card p-4 shadow-sm">
                    <div className="flex items-start gap-3">
                      {o.catch_up_freeze ? (
                        <Lock className="mt-0.5 h-5 w-5 text-destructive" aria-hidden="true" />
                      ) : (
                        <Unlock className="mt-0.5 h-5 w-5 text-muted-foreground" aria-hidden="true" />
                      )}
                      <div className="flex-1">
                        <p className="font-semibold">Catch-up freeze {o.catch_up_freeze ? 'is on' : 'is off'}</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          When on, up-to-date members pause while members who are behind fill their missed weeks
                          oldest first.
                        </p>
                      </div>
                    </div>
                    {moneyOfficer ? (
                      <Button
                        variant={o.catch_up_freeze ? 'outline' : 'default'}
                        className="mt-3 h-11 w-full rounded-xl"
                        disabled={busy || shell.overviewLoading || Boolean(shell.errors.overview)}
                        onClick={() => void toggleFreeze()}
                      >
                        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {o.catch_up_freeze ? 'Turn freeze off' : 'Turn freeze on'}
                      </Button>
                    ) : (
                      <p className="mt-3 text-xs text-muted-foreground">Only the treasurer can change this.</p>
                    )}
                    {freezeError && (
                      <p role="alert" className="mt-2 text-sm text-destructive">
                        {freezeError}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : tab === 'statements' ? (
              shell.errors.statement ? (
                <ErrorBox message={shell.errors.statement.message} />
              ) : shell.statementLoading ? (
                <div className="space-y-2" aria-busy="true">
                  <Skeleton className="h-16 rounded-2xl" />
                  <Skeleton className="h-16 rounded-2xl" />
                </div>
              ) : shell.statement.length === 0 ? (
                <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                  No members on the books yet.
                </p>
              ) : (
                <>
                  <p className="mb-3 text-xs leading-5 text-muted-foreground">{profile.statementNote}</p>
                  <ul className="divide-y overflow-hidden rounded-2xl bg-card shadow-sm">
                    {shell.statement.map((r) => (
                      <li key={r.member_id} className="p-4">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="truncate font-semibold">{r.display_name}</p>
                          <p className="shrink-0 text-right">
                            <span className="block font-extrabold">{money(r.savings_minor)}</span>
                            <span className="block text-[10px] uppercase tracking-wide text-muted-foreground">
                              {profile.statementBalanceLabel}
                            </span>
                          </p>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {r.line_name || 'No line'} · In {money(r.contributions_minor)} · Out{' '}
                          {money(r.payouts_minor)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </>
              )
            ) : (
              <div className="grid gap-3">
                {profile.books.map((b) => tile(`${base}/reports?tab=${b.id}`, b.label, b.detail, BarChart3))}
              </div>
            )}
          </section>
        </>
      )}
    </Shell>
  );
}
