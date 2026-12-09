import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeartHandshake, ShieldCheck, WalletCards, Plus, CheckCircle2, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useOrg } from '@/v2/lib/org-context';
import { useGroupsSummary } from '@/v2/lib/shell/useShell';
import { ROLE_LABELS } from '@/v2/lib/types';
import { formatMoney } from '@/v2/pages/pool/pool-utils';
import { ErrorBox } from '@/v2/components/Shell';
import { joinedPath, productName } from './navigation';

export function GroupCards() {
  const { memberships, activeOrg, setActiveOrg } = useOrg();
  const summaries = useGroupsSummary();
  const navigate = useNavigate();
  const activeCard = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    activeCard.current?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }, [activeOrg?.id]);
  return <section aria-labelledby="groups-heading">
    <div className="mb-3 flex items-center justify-between gap-3"><h2 id="groups-heading" className="text-base font-bold">My groups</h2><Button asChild variant="link" className="h-auto p-0 text-xs"><Link to="/app/join"><Plus />Join a group</Link></Button></div>
    {summaries.error && <div className="mb-3"><ErrorBox message={summaries.error.message} onRetry={() => void summaries.refetch()} /></div>}
    <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0" aria-label="Choose a group">
      {memberships.map((m) => {
        const org = m.organization;
        const summary = summaries.data?.find((s) => s.organization_id === org.id);
        const selected = activeOrg?.id === org.id;
        const Icon = org.template === 'village_funeral' ? HeartHandshake : org.template === 'burial_society' ? ShieldCheck : WalletCards;
        const tone = org.template === 'village_funeral' ? 'bg-success/10 text-success' : org.template === 'burial_society' ? 'bg-info/10 text-info' : 'bg-accent/15 text-accent-foreground';
        return <Button key={m.id} ref={selected ? activeCard : undefined} variant="ghost" aria-label={`Select ${org.name}`} aria-pressed={selected} onClick={() => { setActiveOrg(org.id); navigate(joinedPath(org.id, 'home')); }} className={`relative h-auto w-[min(82vw,320px)] shrink-0 snap-start flex-col items-stretch gap-0 whitespace-normal rounded-2xl border bg-card p-5 text-left shadow-sm hover:bg-card ${selected ? 'border-accent ring-1 ring-accent' : 'border-border'}`}>
          <span className="flex items-center justify-between"><span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}><Icon /></span>{selected ? <CheckCircle2 className="text-accent" /> : <ChevronRight className="text-muted-foreground" />}</span>
          <span className="mt-4 line-clamp-2 min-h-12 text-base font-bold leading-6">{org.name}</span>
          <span className="mt-1 text-xs text-muted-foreground">{productName(org.template)} · {ROLE_LABELS[m.role]}</span>
          <span className="mt-4 border-t border-border pt-3">
            <span className="block text-xs text-muted-foreground">{org.template === 'village_funeral' ? 'Open collections' : org.template === 'burial_society' ? 'Group benefit' : 'My savings'}</span>
            {summaries.isLoading ? <Skeleton className="mt-1 h-7 w-28" /> : <span className="mt-1 block text-xl font-extrabold">{summary ? org.template === 'village_funeral' ? summary.open_events : formatMoney(org.template === 'burial_society' ? summary.benefit_minor : summary.savings_minor, org.currency) : '—'}</span>}
            <span className={`mt-2 block text-xs ${summary && org.template !== 'village_funeral' && summary.weeks_behind > 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
              {m.status !== 'active' ? m.status : !summary ? 'Standing unavailable' : org.template === 'village_funeral' ? summary.open_events > 0 ? 'Collection in progress' : 'Register ready · no open collection' : summary.weeks_behind > 0 ? `${summary.weeks_behind} weeks behind` : 'Up to date'}
            </span>
          </span>
        </Button>;
      })}
      <Button asChild variant="outline" className="h-auto min-h-60 w-40 shrink-0 snap-start flex-col gap-3 whitespace-normal rounded-2xl border-dashed bg-transparent"><Link to="/app/new"><Plus /><span>Start a group</span></Link></Button>
    </div>
  </section>;
}
