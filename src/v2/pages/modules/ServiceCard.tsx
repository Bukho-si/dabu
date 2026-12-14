import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import type { ServiceModule } from './catalog';
import { ModuleIcon } from './ModuleIcon';

export function ServiceCard({ module, joined }: { module: ServiceModule; joined?: number }) {
  return (
    <Link to={`/app/m/${module.key}`} className="flex items-start gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border/60 transition hover:ring-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary text-accent"><ModuleIcon name={module.icon} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-foreground">{module.title}</span>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${module.price === 'Free' ? 'bg-accent/20 text-foreground' : 'bg-muted text-muted-foreground'}`}>{module.price}</span>
          {!module.live && <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Coming soon</span>}
        </span>
        <span className="mt-1 block text-sm leading-6 text-muted-foreground">{module.who}</span>
        <span className="mt-1 block text-xs font-medium text-muted-foreground">{module.how.join(' → ')}</span>
        {!!joined && <span className="mt-2 inline-flex rounded-md bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">{joined} {joined === 1 ? 'group' : 'groups'}</span>}
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 self-center text-muted-foreground" aria-hidden />
    </Link>
  );
}
