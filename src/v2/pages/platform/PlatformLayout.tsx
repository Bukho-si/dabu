import { useRef, useState } from 'react';
import { Building2, Receipt, LayoutDashboard, Loader2, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { NavLink, Outlet, useOutletContext } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BackLink } from '@/v2/components/BackLink';
import { ErrorBox, Shell } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import { usePlatform } from '@/v2/lib/platform/usePlatform';
import { useAuth } from '@/hooks/useAuth';
import { operatorAccess } from './operator-access';

export type PlatformPageContext = ReturnType<typeof usePlatform> & {
  refresh: () => Promise<void>;
};

export function usePlatformPage(): PlatformPageContext {
  return useOutletContext<PlatformPageContext>();
}

export default function PlatformLayout() {
  const platform = usePlatform();
  const { user } = useAuth();
  const access = operatorAccess(user?.id, platform.operators, !platform.errors.operators);
  const queryClient = useQueryClient();
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['v2', 'platform'] });
  };

  return (
    <Shell back={<BackLink to="/app" label="Your groups" />}>
      {platform.isLoading ? (
        <div aria-busy="true">
          <Skeleton className="h-9 w-52" />
          <Skeleton className="mt-3 h-5 w-full max-w-sm" />
          <Skeleton className="mt-6 h-14 rounded-2xl" />
          <Skeleton className="mt-6 h-48 rounded-2xl" />
        </div>
      ) : platform.errors.isOperator ? (
        <ErrorBox message={platform.errors.isOperator.message} onRetry={() => void refresh()} />
      ) : !platform.isOperator ? (
        <RequestOperatorAccess platform={platform} />
      ) : (
        <>
          <header>
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Dabu platform</p>
              <span className="rounded-full bg-primary/15 px-2.5 py-1 text-[11px] font-bold text-foreground">{access.role ?? 'Operator'}</span>
              {platform.isMock && <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-bold text-muted-foreground">Demo</span>}
            </div>
            <h1 className="mt-2 text-2xl font-extrabold">Dabu control room</h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">Societies · Dabu billing · Platform access</p>
          </header>
          <PlatformNavigation pendingCount={platform.requests.filter((request) => request.status === 'pending').length} />
          <div className="mt-6">
            <Outlet context={{ ...platform, refresh } satisfies PlatformPageContext} />
          </div>
        </>
      )}
    </Shell>
  );
}

function PlatformNavigation({ pendingCount }: { pendingCount: number }) {
  const items = [
    { to: '/platform', end: true, label: 'Dashboard', icon: LayoutDashboard },
    { to: '/platform/societies', end: false, label: 'Societies', icon: Building2 },
    { to: '/platform/billing', end: false, label: 'Billing', icon: Receipt },
    { to: '/platform/approvals', end: false, label: 'Approvals', icon: UserCheck },
    { to: '/platform/operators', end: false, label: 'Operators', icon: Users },
  ];

  return (
    <nav aria-label="Platform owner sections" className="mt-6 grid grid-cols-5 gap-1 rounded-2xl bg-muted p-1">
      {items.map(({ to, end, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-card hover:text-foreground'}`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          <span>{label}</span>
          {label === 'Approvals' && pendingCount > 0 && (
            <span className="absolute right-2 top-1.5 grid min-h-5 min-w-5 place-items-center rounded-full bg-foreground px-1 text-[10px] text-background" aria-label={`${pendingCount} pending requests`}>
              {pendingCount}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function RequestOperatorAccess({ platform }: { platform: ReturnType<typeof usePlatform> }) {
  const [busy, setBusy] = useState(false);
  const [requested, setRequested] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastRequest = useRef(0);

  const requestAccess = async () => {
    const now = Date.now();
    if (busy || now - lastRequest.current < 500) return;
    lastRequest.current = now;
    setBusy(true);
    setError(null);
    try {
      await platform.requestOperator();
      setRequested(true);
    } catch (cause) {
      setError(friendlyError((cause as Error).message));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl bg-card p-6 text-center shadow-sm" aria-labelledby="platform-access-title">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-primary/15"><ShieldCheck className="h-6 w-6 text-foreground" /></span>
      <h1 id="platform-access-title" className="mt-4 text-xl font-extrabold">Platform operator access required</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">This console is restricted to approved platform operators. Request access and an existing operator can review it.</p>
      {requested ? (
        <div role="status" className="mt-5 rounded-xl border border-success/30 bg-success/5 p-4 text-sm font-semibold">Your request is awaiting review.</div>
      ) : (
        <Button className="mt-5 h-12 w-full rounded-xl" disabled={busy} onClick={() => void requestAccess()}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserCheck className="mr-2 h-4 w-4" />}
          Request operator access
        </Button>
      )}
      {error && <div className="mt-4 text-left"><ErrorBox message={error} /></div>}
    </section>
  );
}
