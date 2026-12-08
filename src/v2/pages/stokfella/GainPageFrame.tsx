import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { HandCoins, RefreshCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BackLink } from '@/v2/components/BackLink';
import { ErrorBox, Shell } from '@/v2/components/Shell';
import type { PoolPageState } from '@/v2/pages/pool/usePoolPage';

interface GainPageFrameProps {
  page: PoolPageState;
  title: string;
  description: string;
  children: ReactNode;
}

export function GainPageFrame({ page, title, description, children }: GainPageFrameProps) {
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
          <nav aria-label="Stokfella sections" className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
            <GainNavLink to={`${groupPath}/stokfella`} label="Rounds" icon={RefreshCcw} />
            <GainNavLink to={`${groupPath}/loans`} label="Loans" icon={HandCoins} />
          </nav>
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

function GainNavLink({ to, label, icon: Icon }: { to: string; label: string; icon: typeof RefreshCcw }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => `flex min-h-14 items-center justify-center gap-2 rounded-xl px-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-card hover:text-foreground'}`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {label}
    </NavLink>
  );
}
