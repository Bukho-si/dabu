import { useRef, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ErrorBox } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import type { FuneralKind, OpenFuneralInput } from '@/v2/lib/funeral/types';
import { EVENT_KIND_COPY } from './funeral-utils';
import { parseAmountToMinor } from '@/v2/pages/pool/pool-utils';

export function OpenEventDialog({ open, currency, organizationId, onClose, onOpen, onDone }: { open: boolean; currency: string; organizationId: string; onClose: () => void; onOpen: (input: OpenFuneralInput) => Promise<string>; onDone: (id: string) => void }) {
  const [kind, setKind] = useState<FuneralKind>('funeral');
  const copy = EVENT_KIND_COPY[kind];
  const [title, setTitle] = useState('');
  const [deceasedName, setDeceasedName] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [familyContactName, setFamilyContactName] = useState('');
  const [familyContactPhone, setFamilyContactPhone] = useState('');
  const [noticeText, setNoticeText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSubmit = useRef(0);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const now = Date.now();
    if (busy || now - lastSubmit.current < 500) return;
    const targetMinor = parseAmountToMinor(target);
    if (!title.trim() || !deceasedName.trim()) { setError(`Enter the event title and ${copy.personLabel.toLowerCase()}.`); return; }
    if (!targetMinor) { setError('Enter a contribution greater than zero, with no more than two decimal places.'); return; }
    lastSubmit.current = now;
    setBusy(true);
    setError(null);
    void onOpen({ organizationId, kind, title: title.trim(), deceasedName: deceasedName.trim(), targetMinor, deadline: deadline ? new Date(deadline).toISOString() : null, familyContactName: familyContactName.trim(), familyContactPhone: familyContactPhone.trim(), noticeText: noticeText.trim() }).then((id) => {
      setTitle(''); setDeceasedName(''); setTarget(''); setDeadline(''); setFamilyContactName(''); setFamilyContactPhone(''); setNoticeText(''); setKind('funeral');
      onDone(id);
    }).catch((cause) => setError(friendlyError((cause as Error).message))).finally(() => setBusy(false));
  };

  return <Dialog open={open} onOpenChange={(next) => { if (!next && !busy) onClose(); }}><DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl"><DialogHeader><DialogTitle>Open a {copy.noun}</DialogTitle><DialogDescription>Start one shared village collection. Each line’s progress will be tracked separately.</DialogDescription></DialogHeader><form onSubmit={submit} className="space-y-4"><div role="radiogroup" aria-label="Kind of collection" className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">{(['funeral', 'emergency'] as FuneralKind[]).map((k) => { const Icon = EVENT_KIND_COPY[k].icon; return <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={`flex h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors ${kind === k ? 'bg-card shadow-sm' : 'text-muted-foreground'}`}><Icon className="h-4 w-4" />{EVENT_KIND_COPY[k].label}</button>; })}</div><div><Label htmlFor="funeral-title">Event title</Label><Input id="funeral-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder={copy.titlePlaceholder} maxLength={120} className="mt-1 h-12 rounded-xl" /></div><div><Label htmlFor="funeral-deceased">{copy.personLabel}</Label><Input id="funeral-deceased" value={deceasedName} onChange={(event) => setDeceasedName(event.target.value)} maxLength={120} className="mt-1 h-12 rounded-xl" /></div><div className="grid grid-cols-2 gap-3"><div><Label htmlFor="funeral-target">Target per member ({currency})</Label><Input id="funeral-target" inputMode="decimal" value={target} onChange={(event) => setTarget(event.target.value)} placeholder="50.00" className="mt-1 h-12 rounded-xl" /></div><div><Label htmlFor="funeral-deadline">Deadline (optional)</Label><Input id="funeral-deadline" type="datetime-local" value={deadline} onChange={(event) => setDeadline(event.target.value)} className="mt-1 h-12 rounded-xl" /></div></div><div><Label htmlFor="funeral-contact-name">{copy.contactLabel} (optional)</Label><Input id="funeral-contact-name" value={familyContactName} onChange={(event) => setFamilyContactName(event.target.value)} className="mt-1 h-12 rounded-xl" /></div><div><Label htmlFor="funeral-contact-phone">{copy.contactLabel} phone (optional)</Label><Input id="funeral-contact-phone" type="tel" value={familyContactPhone} onChange={(event) => setFamilyContactPhone(event.target.value)} className="mt-1 h-12 rounded-xl" /></div><div><Label htmlFor="funeral-notice">Village notice (optional)</Label><Textarea id="funeral-notice" value={noticeText} onChange={(event) => setNoticeText(event.target.value)} maxLength={1000} className="mt-1 min-h-24 rounded-xl" placeholder="A short, respectful message for the public page" /></div>{error && <ErrorBox message={error} />}<DialogFooter className="gap-2 sm:space-x-0"><Button type="button" variant="outline" className="h-11 rounded-xl" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" className="h-11 rounded-xl" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Open {copy.noun}</Button></DialogFooter></form></DialogContent></Dialog>;
}
