import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BackLink } from '@/v2/components/BackLink';
import { ErrorBox, Shell } from '@/v2/components/Shell';
import type { PoolPageState } from './usePoolPage';

interface PoolPageFrameProps {
  page: PoolPageState;
  title: string;
  description: string;
  children?: ReactNode;
}

export function PoolPageFrame({ page, title, children }: PoolPageFrameProps) {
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
          <header>
            <p className="text-xs font-semibold text-muted-foreground">{membership.organization.name}</p>
            <h1 className="mt-1 text-2xl font-extrabold">{title}</h1>
          </header>
          <div className="mt-6">{children}</div>
        </>
      )}
    </Shell>
  );
}

