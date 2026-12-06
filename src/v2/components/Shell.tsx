import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { brand } from '@/v2/lib/brand';

export function BrandMark({ to = '/app' }: { to?: string }) {
  return (
    <Link to={to} className="flex items-center gap-2 font-extrabold tracking-tight text-foreground">
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-sm text-accent">D</span>
      {brand.name}
    </Link>
  );
}

export function Shell({ children, right, back }: { children: ReactNode; right?: ReactNode; back?: ReactNode }) {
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

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
      <p className="font-semibold text-destructive">Something went wrong</p>
      <p className="mt-1 text-muted-foreground">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-3 font-semibold text-foreground underline underline-offset-4">
          Try again
        </button>
      )}
    </div>
  );
}
