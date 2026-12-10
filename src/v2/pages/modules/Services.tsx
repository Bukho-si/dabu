import { Skeleton } from '@/components/ui/skeleton';
import { Shell, ErrorBox } from '@/v2/components/Shell';
import { useOrg } from '@/v2/lib/org-context';
import { SignOutButton } from '@/v2/pages/Groups';
import { SERVICE_MODULES } from './catalog';
import { ServiceCard } from './ServiceCard';

export default function Services() {
  const { memberships, isLoading, error, refresh } = useOrg();
  const name = memberships[0]?.display_name;
  const countFor = (t?: string) => (t ? memberships.filter((m) => m.organization.template === t).length : 0);
  const groups = SERVICE_MODULES.filter((m) => m.kind === 'group');
  const others = SERVICE_MODULES.filter((m) => m.kind !== 'group');

  return (
    <Shell right={<SignOutButton />}>
      <h1 className="text-2xl font-extrabold tracking-tight">{name ? `Welcome, ${name}` : 'Welcome to Dabu'}</h1>
      <p className="mt-1 text-sm text-muted-foreground">Choose a service. Each one opens only its own groups.</p>
      {error && <div className="mt-4"><ErrorBox message={error.message} onRetry={() => void refresh()} /></div>}
      {isLoading ? (
        <div className="mt-6 space-y-3" aria-busy="true">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
      ) : (
        <>
          <h2 className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">Groups</h2>
          <div className="mt-3 grid gap-3">{groups.map((m) => <ServiceCard key={m.key} module={m} joined={countFor(m.template)} />)}</div>
          <h2 className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">For you and your business</h2>
          <div className="mt-3 grid gap-3 pb-6">{others.map((m) => <ServiceCard key={m.key} module={m} />)}</div>
        </>
      )}
    </Shell>
  );
}
