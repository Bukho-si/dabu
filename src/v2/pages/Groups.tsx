import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, LogOut, Plus, KeyRound, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Shell, ErrorBox } from '@/v2/components/Shell';
import { useOrg } from '@/v2/lib/org-context';
import { ROLE_LABELS, TEMPLATE_LABELS } from '@/v2/lib/types';

export function SignOutButton() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const signOutAndLeave = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await signOut();
      navigate('/welcome', { replace: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant="ghost" size="sm" onClick={signOutAndLeave} disabled={busy}>
      {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <LogOut className="mr-1.5 h-4 w-4" />} Sign out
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
        <section className="grid min-h-[calc(100dvh-11rem)] content-center gap-4 py-6" aria-labelledby="group-choice-title">
          <h2 id="group-choice-title" className="sr-only">Get started with a group</h2>
          <Link to="/app/new" className="group flex min-h-40 items-center gap-4 rounded-2xl bg-primary p-5 text-primary-foreground shadow-sm ring-1 ring-transparent transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary-foreground/10 text-accent"><Plus className="h-6 w-6" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-bold">Create a group</span>
              <span className="mt-1 block text-sm leading-6 text-primary-foreground/70">Start a stokvel or society and invite your people.</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-accent transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link to="/app/join" className="group flex min-h-40 items-center gap-4 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-transparent transition hover:ring-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary text-accent"><KeyRound className="h-6 w-6" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-bold">Join with a code</span>
              <span className="mt-1 block text-sm leading-6 text-muted-foreground">Enter the code your treasurer sent you.</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
        </section>
      ) : (
        <>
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
          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button asChild className="h-12 rounded-xl"><Link to="/app/new"><Plus className="mr-1.5 h-4 w-4" />Create group</Link></Button>
            <Button asChild variant="outline" className="h-12 rounded-xl"><Link to="/app/join"><KeyRound className="mr-1.5 h-4 w-4" />Join with code</Link></Button>
          </div>
        </>
      )}
    </Shell>
  );
}
