import { Link, useNavigate } from 'react-router-dom';
import { Plus, ChevronRight, Settings, HeartHandshake, ShieldCheck, WalletCards } from 'lucide-react';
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
  const active = memberships.find((m) => m.organization.id === activeOrg?.id) ?? memberships[0];
  if (!active) return null;
  const org = active.organization;
  const summary = summaries.data?.find((s) => s.organization_id === org.id);
  const label = org.template === 'village_funeral' ? 'Open collections' : org.template === 'burial_society' ? 'Group benefit' : 'My savings';
  const value = summary ? org.template === 'village_funeral' ? String(summary.open_events) : formatMoney(org.template === 'burial_society' ? summary.benefit_minor : summary.savings_minor, org.currency) : '—';
  const standing = active.status !== 'active' ? active.status : !summary ? 'Standing unavailable' : org.template === 'village_funeral' ? summary.open_events > 0 ? 'Collection in progress' : 'Register ready' : summary.weeks_behind > 0 ? `${summary.weeks_behind} weeks behind` : 'Up to date';
  // Hello Paisa style: one wallet card for the selected group, simple pill switcher underneath.
  return <section aria-label="My group">
    {summaries.error && <div className="mb-3"><ErrorBox message={summaries.error.message} onRetry={() => void summaries.refetch()} /></div>}
    <Link to={`/app/${org.id}?view=groups`} aria-label="Open my groups" className="block rounded-2xl bg-primary p-5 text-primary-foreground shadow-md transition-transform active:scale-[0.99]">
      <p className="text-xs opacity-80">{productName(org.template)} · {ROLE_LABELS[active.role]}</p>
      <p className="mt-1 truncate text-base font-bold">{org.name}</p>
      <p className="mt-4 text-xs opacity-80">{label}</p>
      {summaries.isLoading ? <Skeleton className="mt-1 h-8 w-32 bg-primary-foreground/20" /> : <p className="mt-1 text-3xl font-extrabold text-accent">{value}</p>}
      <p className="mt-2 flex items-center justify-between text-xs opacity-80"><span>{standing}</span><span className="flex items-center gap-1 font-semibold">My groups<ChevronRight className="h-4 w-4" /></span></p>
    </Link>
    <div className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Choose a group">
      {memberships.map((m) => { const sel = m.organization.id === org.id; return <Button key={m.id} size="sm" variant={sel ? 'default' : 'outline'} aria-pressed={sel} onClick={() => { setActiveOrg(m.organization.id); navigate(joinedPath(m.organization.id, 'home')); }} className="shrink-0 rounded-full text-xs">{m.organization.name}</Button>; })}
      <Button asChild size="sm" variant="ghost" className="shrink-0 rounded-full text-xs"><Link to="/app/join"><Plus />Join or start</Link></Button>
    </div>
  </section>;
}

// Hello Paisa "open cards": every group as its own card; tap to open that group, or its settings.
export function MyGroups() {
  const { memberships, activeOrg, setActiveOrg } = useOrg();
  const summaries = useGroupsSummary();
  const navigate = useNavigate();
  return <section>
    <h1 className="text-2xl font-extrabold">My groups</h1>
    {summaries.error && <div className="mt-3"><ErrorBox message={summaries.error.message} onRetry={() => void summaries.refetch()} /></div>}
    <div className="mt-5 space-y-3">
      {memberships.map((m) => {
        const org = m.organization;
        const s = summaries.data?.find((x) => x.organization_id === org.id);
        const Icon = org.template === 'village_funeral' ? HeartHandshake : org.template === 'burial_society' ? ShieldCheck : WalletCards;
        const label = org.template === 'village_funeral' ? 'Open collections' : org.template === 'burial_society' ? 'Group benefit' : 'My savings';
        const value = s ? org.template === 'village_funeral' ? String(s.open_events) : formatMoney(org.template === 'burial_society' ? s.benefit_minor : s.savings_minor, org.currency) : '—';
        const open = (path: string) => { setActiveOrg(org.id); navigate(path); };
        return <div key={m.id} className={`rounded-2xl border bg-card p-4 shadow-sm ${activeOrg?.id === org.id ? 'border-accent' : 'border-border'}`}>
          <button type="button" onClick={() => open(joinedPath(org.id, 'home'))} className="flex w-full items-center gap-3 text-left">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-accent"><Icon className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1"><span className="block truncate font-bold">{org.name}</span><span className="block text-xs text-muted-foreground">{productName(org.template)} · {ROLE_LABELS[m.role]}</span></span>
            <span className="text-right"><span className="block text-[11px] text-muted-foreground">{label}</span>{summaries.isLoading ? <Skeleton className="h-5 w-16" /> : <span className="block font-extrabold">{value}</span>}</span>
          </button>
          <div className="mt-3 flex gap-2 border-t border-border pt-3">
            <Button size="sm" className="flex-1 rounded-full" onClick={() => open(joinedPath(org.id, 'home'))}>Open group</Button>
            <Button size="sm" variant="outline" className="flex-1 rounded-full" onClick={() => open(`/app/${org.id}/documents`)}><Settings />Group settings</Button>
          </div>
        </div>;
      })}
      <Button asChild variant="outline" className="h-12 w-full rounded-2xl border-dashed"><Link to="/app/join"><Plus />Join or start a group</Link></Button>
    </div>
  </section>;
}
