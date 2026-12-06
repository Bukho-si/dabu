import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, LogOut, Plus, KeyRound } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Shell, ErrorBox } from '@/v2/components/Shell';
import { useOrg } from '@/v2/lib/org-context';
import { ROLE_LABELS, TEMPLATE_LABELS } from '@/v2/lib/types';

export function SignOutButton() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  return (
    <Button variant="ghost" size="sm" onClick={async () => { await signOut(); navigate('/welcome', { replace: true }); }}>
      <LogOut className="mr-1.5 h-4 w-4" /> Sign out
    </Button>
  );
}

export default function Groups() {
  const { memberships, activeOrg, isLoading, error, refresh, setActiveOrg } = useOrg();
  const navigate = useNavigate();

  return (
    <Shell right={<SignOutButton />}>
      <h1 className="text-2xl font-extrabold tracking-tight">Your groups</h1>

      {isLoading ? (
        <div className="mt-6 space-y-3" aria-busy="true">
          {[0, 1].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
        </div>
      ) : error ? (
        <div className="mt-6"><ErrorBox message={error.message} onRetry={() => void refresh()} /></div>
      ) : memberships.length === 0 ? (
        <div className="mt-6 rounded-2xl bg-card p-6 text-center shadow-sm">
          <p className="font-semibold">You're not in a group yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Start one for your stokvel or society, or join with a code from your treasurer.</p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {memberships.map((m) => {
            const active = m.organization_id === activeOrg?.id;
            return (
              <li key={m.id}>
                <button
                  onClick={() => { setActiveOrg(m.organization_id); navigate(`/app/${m.organization_id}`); }}
                  className={`flex w-full items-center gap-4 rounded-2xl bg-card p-4 text-left shadow-sm ring-1 transition ${active ? 'ring-accent' : 'ring-transparent hover:ring-border'}`}
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary font-bold text-accent">
                    {m.organization.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{m.organization.name}</span>
                    <span className="block text-sm text-muted-foreground">{TEMPLATE_LABELS[m.organization.template]} · {ROLE_LABELS[m.role]}</span>
                  </span>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button asChild className="h-12 rounded-xl"><Link to="/app/new"><Plus className="mr-1.5 h-4 w-4" />Create group</Link></Button>
        <Button asChild variant="outline" className="h-12 rounded-xl"><Link to="/app/join"><KeyRound className="mr-1.5 h-4 w-4" />Join with code</Link></Button>
      </div>
    </Shell>
  );
}
