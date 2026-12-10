import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BrandMark, Shell } from '@/v2/components/Shell';
import { brand } from '@/v2/lib/brand';
import { SERVICE_MODULES } from '@/v2/pages/modules/catalog';
import { ServiceCard } from '@/v2/pages/modules/ServiceCard';

export default function Welcome() {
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
          <span className="shrink-0 text-xs font-semibold text-muted-foreground">{SERVICE_MODULES.length} services</span>
        </div>

        <div className="mt-4 grid gap-3">
          {SERVICE_MODULES.map((m) => <ServiceCard key={m.key} module={m} />)}
        </div>
      </section>
    </Shell>
  );
}
