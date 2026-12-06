import { useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Loader2, MailCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shell, ErrorBox } from '@/v2/components/Shell';
import { FullPageSpinner } from '@/v2/components/RequireAuth';

function safeNext(raw: string | null): string {
  return raw && raw.startsWith('/app') && !raw.startsWith('//') ? raw : '/app';
}

export default function SignIn() {
  const { user, isLoading } = useAuth();
  const [params, setParams] = useSearchParams();
  const mode = params.get('mode') === 'signup' ? 'signup' : 'signin';
  const next = safeNext(params.get('next'));
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (isLoading) return <FullPageSpinner />;
  if (user) return <Navigate to={next} replace />;

  const switchMode = (m: 'signin' | 'signup') => {
    const p = new URLSearchParams(params);
    if (m === 'signup') p.set('mode', 'signup'); else p.delete('mode');
    setParams(p, { replace: true });
    setError(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}${next}`, data: { full_name: name.trim() } },
        });
        if (error) throw error;
        if (!data.session) setSentTo(email.trim());
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
    } catch (err) {
      const msg = (err as Error).message;
      setError(/email not confirmed/i.test(msg) ? 'Please confirm your email first. Check your inbox for the link.' : msg);
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <Shell>
        <div className="rounded-2xl bg-card p-6 text-center shadow-sm">
          <MailCheck className="mx-auto h-10 w-10 text-accent" />
          <h1 className="mt-4 text-xl font-bold">Check your email</h1>
          <p className="mt-2 text-sm text-muted-foreground">We sent a confirmation link to <span className="font-semibold text-foreground">{sentTo}</span>. Open it on this phone to continue.</p>
          <Button variant="outline" className="mt-6 h-11 w-full rounded-xl" onClick={() => { setSentTo(null); switchMode('signin'); }}>
            I've confirmed, sign in
          </Button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <h1 className="text-2xl font-extrabold tracking-tight">{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{mode === 'signup' ? 'One account for all your groups.' : 'Sign in to see your groups.'}</p>

      <div className="mt-6 grid grid-cols-2 rounded-xl bg-muted p-1 text-sm font-semibold" role="tablist">
        {(['signin', 'signup'] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => switchMode(m)}
            className={`h-10 rounded-lg transition ${mode === m ? 'bg-card shadow-sm' : 'text-muted-foreground'}`}>
            {m === 'signin' ? 'Sign in' : 'Sign up'}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl bg-card p-5 shadow-sm">
        {mode === 'signup' && (
          <div className="space-y-1.5">
            <Label htmlFor="name">Full name</Label>
            <Input id="name" autoComplete="name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className="h-12 rounded-xl" />
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-xl" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 rounded-xl" />
        </div>
        {error && <ErrorBox message={error} />}
        <Button type="submit" disabled={busy} className="h-12 w-full rounded-xl text-base">
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {mode === 'signup' ? 'Create account' : 'Sign in'}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to Dabu? <Link to="/welcome" className="font-semibold text-foreground underline underline-offset-4">See what it does</Link>
      </p>
    </Shell>
  );
}
