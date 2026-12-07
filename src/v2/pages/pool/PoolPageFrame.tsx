import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { CalendarRange, HandCoins, ShieldCheck, WalletCards } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BackLink } from '@/v2/components/BackLink';
import { ErrorBox, Shell } from '@/v2/components/Shell';
import { canVerifyPayments } from './pool-utils';
import type { PoolPageState } from './usePoolPage';

interface PoolPageFrameProps {
  page: PoolPageState;
  title: string;
  description: string;
  children?: ReactNode;
}

export function PoolPageFrame({ page, title, description, children }: PoolPageFrameProps) {
  const { membership } = page;
  const groupPath = membership ? `/app/${membership.organization_id}` : '/app';

  return (
    <Shell back={<BackLink to={groupPath} label={membership?.organization.name ?? 'Your groups'} />}>
      {page.isResolving ? (
        <div aria-busy="true">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="mt-3 h-5 w-full max-w-sm" />
          <Skeleton className="mt-6 h-32 rounded-2xl" />
        </div>
      ) : page.error ? (
        <ErrorBox message={page.error.message} onRetry={() => void page.refresh()} />
      ) : !membership ? (
        <div className="rounded-2xl bg-card p-6 text-center shadow-sm">
          <p className="font-semibold">Group not found</p>
          <p className="mt-1 text-sm text-muted-foreground">You’re not a member of this group, or it no longer exists.</p>
          <Button asChild variant="outline" className="mt-4 rounded-xl"><NavLink to="/app">Back to your groups</NavLink></Button>
        </div>
      ) : (
        <>
          <PoolNavigation page={page} />
          <header className="mt-6">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{membership.organization.name}</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{title}</h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
          </header>
          <div className="mt-6">{children}</div>
        </>
      )}
    </Shell>
  );
}

function PoolNavigation({ page }: { page: PoolPageState }) {
  const membership = page.membership!;
  const base = `/app/${membership.organization_id}`;
  const items = [
    { to: `${base}/cycles`, label: 'Cycles', icon: CalendarRange },
    { to: `${base}/contribute`, label: 'Contribute', icon: HandCoins },
    ...(canVerifyPayments(membership.role) ? [{ to: `${base}/verify`, label: 'Verify', icon: ShieldCheck }] : []),
    { to: `${base}/statement`, label: 'Statement', icon: WalletCards },
  ];

  return (
    <nav aria-label="Contribution pool sections" className={`grid gap-1 rounded-2xl bg-muted p-1 ${items.length === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}>
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-card hover:text-foreground'}`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
