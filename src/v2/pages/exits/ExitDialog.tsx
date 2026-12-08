import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { friendlyError } from '@/v2/components/countries';
import { useActionLock } from '@/v2/pages/stokfella/useActionLock';
import { EXIT_REASON_LABELS, funeralToggleAllowed, type ExitReason } from './exit-utils';

interface Props {
  open: boolean;
  members: { id: string; name: string; lineName: string }[];
  onClose: () => void;
  onSettle: (a: { memberId: string; reason: ExitReason; offsetLoan?: boolean; openFuneralEvent?: boolean; channel?: 'cash' | 'bank' | 'mobile_money' }) => Promise<{ payout_minor: number; receipt_no: string }>;
  onDone: (name: string, result: { payout_minor: number; receipt_no: string }) => void;
}

export function ExitDialog({ open, members, onClose, onSettle, onDone }: Props) {
  const [memberId, setMemberId] = useState('');
  const [reason, setReason] = useState<ExitReason>('resigned');
  const [offset, setOffset] = useState(false);
  const [funeral, setFuneral] = useState(false);
  const [channel, setChannel] = useState<'cash' | 'bank' | 'mobile_money'>('cash');
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useActionLock();

  useEffect(() => { if (open) { setMemberId(''); setReason('resigned'); setOffset(false); setFuneral(false); setConfirm(false); setError(null); } }, [open]);
  useEffect(() => { if (!funeralToggleAllowed(reason)) setFuneral(false); }, [reason]);

  const name = members.find((m) => m.id === memberId)?.name ?? '';
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!memberId) { setError('Choose a member.'); return; }
    if (!confirm) { setError('Tick the confirmation first.'); return; }
    void run(async () => {
      setError(null);
      try { onDone(name, await onSettle({ memberId, reason, offsetLoan: offset, openFuneralEvent: funeral, channel })); }
      catch (c) {
        const msg = (c as Error).message;
        setError(msg.includes('loan exceeds savings') ? 'Their loan is bigger than their savings, so it can’t be taken from the payout. Turn off “Take loan from payout”.' : friendlyError(msg));
      }
    });
  };
  const sel = 'mt-1 h-12 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle>End membership</DialogTitle>
          <DialogDescription>The member is archived, never deleted. Their savings are paid out with a receipt and kept for year-end reports.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><Label htmlFor="exit-member">Member</Label><select id="exit-member" className={sel} value={memberId} onChange={(e) => setMemberId(e.target.value)}><option value="">Choose a member…</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.lineName}</option>)}</select></div>
          <div><Label htmlFor="exit-reason">Reason</Label><select id="exit-reason" className={sel} value={reason} onChange={(e) => setReason(e.target.value as ExitReason)}>{(Object.keys(EXIT_REASON_LABELS) as ExitReason[]).map((r) => <option key={r} value={r}>{EXIT_REASON_LABELS[r]}</option>)}</select></div>
          <div><Label htmlFor="exit-channel">Pay out by</Label><select id="exit-channel" className={sel} value={channel} onChange={(e) => setChannel(e.target.value as typeof channel)}><option value="cash">Cash</option><option value="bank">Bank transfer</option><option value="mobile_money">Mobile money</option></select></div>
          <div className="flex items-start justify-between gap-3 rounded-xl bg-muted p-3">
            <div><Label htmlFor="exit-offset" className="font-semibold">Take loan from payout</Label><p className="mt-1 text-xs text-muted-foreground">Optional. Off: savings are paid in full and any loan stays on the book.</p></div>
            <Switch id="exit-offset" checked={offset} onCheckedChange={setOffset} />
          </div>
          <div className={`flex items-start justify-between gap-3 rounded-xl bg-muted p-3 ${funeralToggleAllowed(reason) ? '' : 'opacity-50'}`}>
            <div><Label htmlFor="exit-funeral" className="font-semibold">Open the funeral collection</Label><p className="mt-1 text-xs text-muted-foreground">Only for a death. Uses the funeral benefit set in Constitution &amp; rules; nothing opens if no benefit is set.</p></div>
            <Switch id="exit-funeral" checked={funeral} disabled={!funeralToggleAllowed(reason)} onCheckedChange={setFuneral} />
          </div>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 h-4 w-4" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} />I confirm the committee approved ending {name || 'this'} membership. This can’t be undone here.</label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" variant="destructive" className="h-12 w-full rounded-xl" disabled={busy || !memberId || !confirm}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Settle and archive</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
