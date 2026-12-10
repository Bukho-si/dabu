import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, ChevronRight, KeyRound, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Shell, ErrorBox } from '@/v2/components/Shell';
import { BackLink } from '@/v2/components/BackLink';
import { useOrg } from '@/v2/lib/org-context';
import { ROLE_LABELS } from '@/v2/lib/types';
import { useGroupsSummary } from '@/v2/lib/shell/useShell';
import { formatMoney } from '@/v2/pages/pool/pool-utils';
import { findModule } from './catalog';
import { ModuleIcon } from './ModuleIcon';

export default function ModuleHub() {
  const { moduleKey } = useParams();
  const module = findModule(moduleKey);
  const { memberships, isLoading, error, refresh } = useOrg();
  const summary = useGroupsSummary();
  if (!module) return <Navigate to="/app" replace />;

  const mine = module.template ? memberships.filter((m) => m.organization.template === module.template) : [];
  const byId = new Map((summary.data ?? []).map((s) => [s.organization_id, s]));

  return (
    <Shell back={<BackLink to="/app" label="Services" />}>
      <section className="rounded-3xl bg-primary p-5 text-primary-foreground">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-foreground/10 text-accent"><ModuleIcon name={module.icon} /></span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight">{module.title}</h1>
        <p className="mt-1 text-sm text-primary-foreground/75">{module.who}</p>
        <span className="mt-3 inline-flex rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">{module.price}</span>
      </section>

      {isLoading ? (
        <div className="mt-6 space-y-3" aria-busy="true"><Skeleton className="h-24 rounded-2xl" /><Skeleton className="h-24 rounded-2xl" /></div>
      ) : error ? (
        <div className="mt-6"><ErrorBox message={error.message} onRetry={() => void refresh()} /></div>
      ) : mine.length > 0 ? (
        <section className="mt-6" aria-labelledby="my-obligations">
          <h2 id="my-obligations" className="text-lg font-extrabold">My obligations</h2>
          <div className="mt-3 grid gap-3">
            {mine.map((m) => {
              const s = byId.get(m.organization_id);
              const cur = m.organization.currency;
              const behind = s?.weeks_behind ?? 0;
              const isOnceOff = module.template === 'village_funeral';
              const status = s ? (isOnceOff ? (s.open_events > 0 ? `${s.open_events} open ${s.open_events === 1 ? 'collection' : 'collections'}` : 'No open collection') : behind > 0 ? `${behind} ${behind === 1 ? 'payment' : 'payments'} missed` : 'Up to date') : null;
              const payTo = isOnceOff ? `/app/${m.organization_id}/funeral` : `/app/${m.organization_id}/contribute`;
              const payLabel = isOnceOff ? 'Contribute' : module.template === 'burial_society' ? 'Pay my subs' : 'Make a contribution';
              const showPay = !isOnceOff || (s?.open_events ?? 0) > 0;
              return (
                <article key={m.organization_id} className="rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border/60">
                  <Link to={`/app/${m.organization_id}`} className="flex items-center gap-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{m.organization.name}</span>
                      <span className="text-xs text-muted-foreground">{ROLE_LABELS[m.role]}</span>
                    </span>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden />
                  </Link>
                  {summary.isLoading ? <Skeleton className="mt-3 h-5 w-40" /> : status && (
                    <p className={`mt-3 text-sm font-semibold ${behind > 0 && !isOnceOff ? 'text-destructive' : 'text-foreground'}`}>{status}</p>
                  )}
                  {s && module.template === 'contribution_pool' && <p className="text-xs text-muted-foreground">My savings {formatMoney(s.savings_minor, cur)}</p>}
                  {s && module.template === 'burial_society' && s.benefit_minor > 0 && <p className="text-xs text-muted-foreground">Funeral benefit {formatMoney(s.benefit_minor, cur)}</p>}
                  {showPay && (
                    <Button asChild className="mt-3 h-11 w-full rounded-xl"><Link to={payTo}>{payLabel}<ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
                  )}
                </article>
              );
            })}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 pb-6">
            <Button asChild variant="outline" className="h-11 rounded-xl bg-card"><Link to="/app/join"><KeyRound className="mr-2 h-4 w-4" />Join another</Link></Button>
            <Button asChild variant="outline" className="h-11 rounded-xl bg-card"><Link to={`/app/new?template=${module.template}`}><Plus className="mr-2 h-4 w-4" />Start new</Link></Button>
          </div>
        </section>
      ) : (
        <section className="mt-6 pb-6" aria-labelledby="how-it-works">
          <h2 id="how-it-works" className="text-lg font-extrabold">How it works</h2>
          <ol className="mt-3 space-y-2">
            {module.how.map((step, i) => (
              <li key={step} className="flex items-center gap-3 rounded-2xl bg-card p-3 shadow-sm"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent/20 text-sm font-bold">{i + 1}</span><span className="text-sm">{step}</span></li>
            ))}
          </ol>
          {module.live ? (
            <div className="mt-6 grid gap-3">
              <p className="text-sm text-muted-foreground">You haven’t joined a group here yet.</p>
              <Button asChild className="h-12 rounded-xl text-base"><Link to="/app/join"><KeyRound className="mr-2 h-4 w-4" />Join with a code</Link></Button>
              <Button asChild variant="outline" className="h-12 rounded-xl bg-card text-base"><Link to={`/app/new?template=${module.template}`}><Plus className="mr-2 h-4 w-4" />{module.startLabel}</Link></Button>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl bg-muted p-4 text-sm">
              <p className="font-semibold">Coming soon</p>
              <p className="mt-1 text-muted-foreground">“{module.startLabel}” opens here when this service launches.</p>
              <Button asChild variant="outline" className="mt-3 h-11 w-full rounded-xl bg-card"><Link to="/app">Back to services</Link></Button>
            </div>
          )}
        </section>
      )}
    </Shell>
  );
}
