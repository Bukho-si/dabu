import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shell, ErrorBox } from '@/v2/components/Shell';
import { BackLink } from '@/v2/components/BackLink';
import { friendlyError } from '@/v2/components/countries';
import { useOrg } from '@/v2/lib/org-context';

export default function JoinGroup() {
  const { joinOrganization } = useOrg();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('code') ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !token.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const id = await joinOrganization(token.trim());
      navigate(`/app/${id}`, { replace: true });
    } catch (err) {
      setError(friendlyError((err as Error).message));
      setBusy(false);
    }
  };

  return (
    <Shell back={<BackLink />}>
      <h1 className="text-2xl font-extrabold tracking-tight">Join a group</h1>
      <p className="mt-1 text-sm text-muted-foreground">Paste the code your treasurer sent you.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="token">Join code</Label>
          <Input id="token" required autoCapitalize="off" autoCorrect="off" spellCheck={false} value={token} onChange={(e) => setToken(e.target.value)} className="h-12 rounded-xl bg-card font-mono" />
        </div>
        {error && <ErrorBox message={error} />}
        <Button type="submit" disabled={busy || !token.trim()} className="h-12 w-full rounded-xl text-base">
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Join group
        </Button>
      </form>
    </Shell>
  );
}
