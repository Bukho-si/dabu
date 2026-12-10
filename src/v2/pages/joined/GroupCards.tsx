import { Link, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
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
    <div className="rounded-2xl bg-primary p-5 text-primary-foreground shadow-md">
      <p className="text-xs opacity-80">{productName(org.template)} · {ROLE_LABELS[active.role]}</p>
      <p className="mt-1 truncate text-base font-bold">{org.name}</p>
      <p className="mt-4 text-xs opacity-80">{label}</p>
      {summaries.isLoading ? <Skeleton className="mt-1 h-8 w-32 bg-primary-foreground/20" /> : <p className="mt-1 text-3xl font-extrabold text-accent">{value}</p>}
      <p className="mt-2 text-xs opacity-80">{standing}</p>
    </div>
    <div className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Choose a group">
      {memberships.map((m) => { const sel = m.organization.id === org.id; return <Button key={m.id} size="sm" variant={sel ? 'default' : 'outline'} aria-pressed={sel} onClick={() => { setActiveOrg(m.organization.id); navigate(joinedPath(m.organization.id, 'home')); }} className="shrink-0 rounded-full text-xs">{m.organization.name}</Button>; })}
      <Button asChild size="sm" variant="ghost" className="shrink-0 rounded-full text-xs"><Link to="/app/join"><Plus />Join or start</Link></Button>
    </div>
  </section>;
}
