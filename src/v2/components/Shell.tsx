import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, ListOrdered, LayoutGrid, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useOrg } from '@/v2/lib/org-context';
import { isCommitteeRole } from '@/v2/pages/committee/committee-utils';
import { joinedPath, joinedTab } from '@/v2/pages/joined/navigation';
import { brand } from '@/v2/lib/brand';

export function BrandMark({ to = '/app' }: { to?: string }) {
  return (
    <Link to={to} className="flex items-center gap-2 font-extrabold text-foreground">
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-sm text-accent">D</span>
      {brand.name}
    </Link>
  );
}

export function Shell({ children, right, back }: { children: ReactNode; right?: ReactNode; back?: ReactNode }) {
  const { pathname } = useLocation();
  if (pathname.startsWith('/app') && pathname !== '/app/signin') {
    return <JoinedShell right={right} back={back}>{children}</JoinedShell>;
  }
  return (
    <div className="min-h-[100dvh] bg-background pb-[env(safe-area-inset-bottom)]">
      <header className="sticky top-0 z-10 border-b border-border/60 bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-lg items-center justify-between gap-2 px-4">
          {back ?? <BrandMark />}
          {right}
        </div>
      </header>
      <main className="mx-auto max-w-lg px-4 py-6">{children}</main>
    </div>
  );
}

function JoinedShell({ children, right, back }: { children: ReactNode; right?: ReactNode; back?: ReactNode }) {
  const { activeMembership, memberships } = useOrg();
  const location = useLocation();
  const routeId = location.pathname.split('/')[2];
  const membership = memberships.find((m) => m.organization_id === routeId) ?? activeMembership;
  const committee = membership ? isCommitteeRole(membership.role) : false;
  const current = joinedTab(location.pathname, location.search, committee);
  const tabs = [
    { id: 'home' as const, label: 'Home', Icon: Home },
    { id: 'activity' as const, label: 'Activity', Icon: ListOrdered },
    { id: 'more' as const, label: 'More', Icon: LayoutGrid },
    ...(committee ? [{ id: 'officers' as const, label: 'Officers', Icon: ShieldCheck }] : []),
  ];
  return (
    <div className="min-h-[100dvh] bg-background pb-[calc(6rem+env(safe-area-inset-bottom))]">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-card/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex min-h-16 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <BrandMark to={membership ? joinedPath(membership.organization_id, 'home') : '/app'} />
          <div className="flex min-w-0 items-center gap-2">
            {membership && <span className="hidden max-w-64 truncate text-sm text-muted-foreground sm:block">{membership.organization.name}</span>}
            {right}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        {back && <div className="mb-5 min-w-0 [&_a]:max-w-full [&_a]:truncate">{back}</div>}
        {children}
      </main>
      <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-around px-2 py-2">
          {tabs.map(({ id, label, Icon }) => <Button key={id} asChild variant="ghost" className={`h-14 min-w-0 flex-1 flex-col gap-1 rounded-xl px-1 text-xs ${current === id ? 'bg-accent/15 text-foreground hover:bg-accent/15' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
            <Link to={membership ? joinedPath(membership.organization_id, id) : '/app'} aria-current={current === id ? 'page' : undefined}><Icon className={current === id ? 'text-accent' : ''} />{label}</Link>
          </Button>)}
        </div>
      </nav>
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
      <p className="font-semibold text-destructive">Something went wrong</p>
      <p className="mt-1 text-muted-foreground">{message}</p>
      {onRetry && (
        <Button variant="link" onClick={onRetry} className="mt-3 px-0 font-semibold">
          Try again
        </Button>
      )}
    </div>
  );
}
