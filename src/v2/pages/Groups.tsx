import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { LogOut, Plus, KeyRound, Loader2, ArrowRight } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Shell, ErrorBox } from '@/v2/components/Shell';
import { useOrg } from '@/v2/lib/org-context';

export function SignOutButton() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const signOutAndLeave = async () => {
    if (busy) return;
    setBusy(true);
    try { await signOut(); navigate('/welcome', { replace: true }); } finally { setBusy(false); }
  };
  return <Button variant="ghost" size="sm" onClick={signOutAndLeave} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <LogOut />}Sign out</Button>;
}

export default function Groups() {
  const { activeOrg, isLoading, error, refresh } = useOrg();
  if (!isLoading && !error && activeOrg) return <Navigate to={`/app/${activeOrg.id}`} replace />;
  return <Shell right={<SignOutButton />}>
    <h1 className="text-2xl font-extrabold">Your groups</h1>
    {isLoading ? <div className="mt-6 space-y-3" aria-busy="true"><Skeleton className="h-64 rounded-2xl" /><Skeleton className="h-24 rounded-2xl" /></div> : error ? <div className="mt-6"><ErrorBox message={error.message} onRetry={() => void refresh()} /></div> : <section className="mt-6 space-y-4">
      <Button asChild variant="ghost" className="h-auto min-h-36 w-full justify-start gap-4 whitespace-normal rounded-2xl bg-primary p-5 text-primary-foreground hover:bg-primary/90"><Link to="/app/new"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary-foreground/10 text-accent"><Plus /></span><span className="min-w-0 flex-1 text-left"><span className="block text-lg font-bold">Create a group</span><span className="mt-2 block text-sm text-primary-foreground/70">Community Contributions or Burial Society</span></span><ArrowRight /></Link></Button>
      <Button asChild variant="outline" className="h-auto min-h-36 w-full justify-start gap-4 whitespace-normal rounded-2xl bg-card p-5"><Link to="/app/join"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent/15"><KeyRound /></span><span className="min-w-0 flex-1 text-left"><span className="block text-lg font-bold">Join with a code</span><span className="mt-2 block text-sm text-muted-foreground">Use your group’s invitation code.</span></span><ArrowRight /></Link></Button>
    </section>}
  </Shell>;
}
