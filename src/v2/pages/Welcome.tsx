import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Flower2,
  RefreshCcw,
  Shield,
  ShoppingBasket,
  Store,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BrandMark, Shell } from '@/v2/components/Shell';
import { brand } from '@/v2/lib/brand';
import { MODULES } from '@/v2/lib/modules';
import { useOrg } from '@/v2/lib/org-context';
import { resolveModuleRoute } from '@/v2/pages/onboarding/module-route';

const MODULE_ICONS: Record<string, LucideIcon> = {
  Flower2,
  Shield,
  Building2,
  RefreshCcw,
  Store,
  Wallet,
  ShoppingBasket,
};

export default function Welcome() {
  const { activeOrg } = useOrg();

  return (
    <Shell back={<BrandMark to="/welcome" />}>
      <section className="py-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">For stokvels and burial societies</p>
        <h1 className="mt-4 max-w-md text-4xl font-extrabold leading-tight tracking-tight">
          Group money,<br /><span className="text-accent">finally clear.</span>
        </h1>
        <p className="mt-5 max-w-md text-base leading-7 text-muted-foreground">
          {brand.name} brings your group's members, contributions and records together in one place.
        </p>
        <div className="mt-8 grid gap-3">
          <Button asChild size="lg" className="h-12 rounded-xl text-base">
            <Link to="/app/signin?mode=signup">
              Create a free account <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-12 rounded-xl bg-card text-base">
            <Link to="/app/signin">I already have an account</Link>
          </Button>
        </div>
      </section>

      <section className="pb-8" aria-labelledby="module-grid-title">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">One home for your money</p>
            <h2 id="module-grid-title" className="mt-1 text-xl font-extrabold tracking-tight">Explore Dabu</h2>
          </div>
          <span className="shrink-0 text-xs font-semibold text-muted-foreground">{MODULES.length} modules</span>
        </div>

        <div className="mt-4 grid gap-3">
          {MODULES.map((module) => {
            const Icon = MODULE_ICONS[module.icon] ?? Wallet;
            const route = module.status === 'live'
              ? resolveModuleRoute(module.route, activeOrg?.id ?? null)
              : null;
            const content = (
              <>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-accent">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{module.title}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${module.status === 'live' ? 'bg-accent/15 text-foreground' : 'bg-muted text-muted-foreground'}`}>
                      {module.status === 'live' ? 'Live' : 'Coming soon'}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm leading-6 text-muted-foreground">{module.description}</span>
                </span>
                {route && <ArrowRight className="h-5 w-5 shrink-0 self-center text-muted-foreground" aria-hidden />}
              </>
            );
            const className = 'flex items-start gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-transparent';

            return route ? (
              <Link key={module.id} to={route} className={`${className} transition hover:ring-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}>
                {content}
              </Link>
            ) : (
              <article key={module.id} className={className} aria-label={`${module.title}, coming soon`}>
                {content}
              </article>
            );
          })}
        </div>
      </section>
    </Shell>
  );
}
