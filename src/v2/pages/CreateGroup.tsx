import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shell, ErrorBox } from '@/v2/components/Shell';
import { BackLink } from '@/v2/components/BackLink';
import { COUNTRIES, friendlyError } from '@/v2/components/countries';
import { useOrg } from '@/v2/lib/org-context';
import { TEMPLATE_LABELS, type OrgTemplate } from '@/v2/lib/types';

const TEMPLATE_HINTS: Record<OrgTemplate, string> = {
  contribution_pool: 'Members pay in on a schedule; the pool pays out or lends.',
  burial_society: 'Monthly premiums that cover members and their families.',
  village_funeral: 'Collect for a funeral when it happens. Free for the community.',
};

export default function CreateGroup() {
  const { createOrganization } = useOrg();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [params] = useSearchParams();
  const preset = params.get('template') as OrgTemplate | null;
  const [template, setTemplate] = useState<OrgTemplate>(preset && preset in TEMPLATE_LABELS ? preset : 'contribution_pool');
  const [country, setCountry] = useState('ZA');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const c = COUNTRIES.find((x) => x.code === country)!;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const id = await createOrganization({ name: name.trim(), template, country, currency: c.currency, timezone: c.timezone });
      navigate(`/app/${id}`, { replace: true });
    } catch (err) {
      setError(friendlyError((err as Error).message));
      setBusy(false);
    }
  };

  return (
    <Shell back={<BackLink />}>
      <h1 className="text-2xl font-extrabold tracking-tight">Create a group</h1>
      <p className="mt-1 text-sm text-muted-foreground">You'll be the owner and can invite members next.</p>
      <form onSubmit={submit} className="mt-6 space-y-6">
        <div className="space-y-1.5">
          <Label htmlFor="name">Group name</Label>
          <Input id="name" required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Soweto Drivers Stokvel" className="h-12 rounded-xl bg-card" />
        </div>
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">Type of group</legend>
          {(Object.keys(TEMPLATE_LABELS) as OrgTemplate[]).map((t) => (
            <label key={t} className={`flex cursor-pointer gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ${template === t ? 'ring-accent' : 'ring-transparent'}`}>
              <input type="radio" name="template" value={t} checked={template === t} onChange={() => setTemplate(t)} className="mt-1 accent-[hsl(var(--accent))]" />
              <span><span className="block font-semibold">{TEMPLATE_LABELS[t]}</span><span className="block text-sm text-muted-foreground">{TEMPLATE_HINTS[t]}</span></span>
            </label>
          ))}
        </fieldset>
        <div className="space-y-1.5">
          <Label htmlFor="country">Country</Label>
          <select id="country" value={country} onChange={(e) => setCountry(e.target.value)} className="h-12 w-full rounded-xl border border-input bg-card px-3 text-sm">
            {COUNTRIES.map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}
          </select>
          <p className="text-xs text-muted-foreground">Currency {c.currency} · Time zone {c.timezone}</p>
        </div>
        {error && <ErrorBox message={error} />}
        <Button type="submit" disabled={busy || name.trim().length < 2} className="h-12 w-full rounded-xl text-base">
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create group
        </Button>
      </form>
    </Shell>
  );
}
