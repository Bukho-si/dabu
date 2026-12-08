import { useRef, useState } from 'react';
import { Check, FileImage, Loader2, ShieldCheck, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { ErrorBox } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import type { Payment } from '@/v2/lib/pool/types';
import { PoolPageFrame } from './PoolPageFrame';
import { usePoolPage } from './usePoolPage';
import { canVerifyPayments, formatDate, formatMoney, PAYMENT_METHOD_LABELS } from './pool-utils';

type Action = 'verify' | 'reject';

export default function Verify() {
  const page = usePoolPage();
  const { pool, membership } = page;
  const [selected, setSelected] = useState<Payment | null>(null);
  const [action, setAction] = useState<Action>('verify');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const lastAction = useRef(0);
  const [slipFor, setSlipFor] = useState<string | null>(null);
  const [slipError, setSlipError] = useState<{ id: string; message: string } | null>(null);

  const viewSlip = async (payment: Payment) => {
    if (slipFor) return;
    setSlipFor(payment.id);
    setSlipError(null);
    const tab = window.open('', '_blank');
    try {
      const { path } = await pool.signedProofUrl(payment.id);
      if (!path) throw new Error('No deposit slip was uploaded for this payment.');
      const { data, error: signError } = await supabase.storage.from('payment-proofs').createSignedUrl(path, 300);
      if (signError || !data?.signedUrl) throw new Error(signError?.message ?? 'Could not open the deposit slip.');
      if (tab) tab.location.href = data.signedUrl; else window.location.assign(data.signedUrl);
    } catch (cause) {
      tab?.close();
      setSlipError({ id: payment.id, message: friendlyError((cause as Error).message) });
    } finally {
      setSlipFor(null);
    }
  };
  const currency = membership?.organization.currency ?? 'ZAR';
  const allowed = membership ? canVerifyPayments(membership.role) : false;
  const submitted = pool.payments.filter((payment) => payment.status === 'submitted');

  const openDialog = (payment: Payment, nextAction: Action) => {
    if (busy) return;
    setSelected(payment);
    setAction(nextAction);
    setReason('');
    setError(null);
    setNotice(null);
  };

  const closeDialog = () => {
    if (busy) return;
    setSelected(null);
    setError(null);
  };

  const runAction = async () => {
    const now = Date.now();
    if (!selected || busy || now - lastAction.current < 500) return;
    if (action === 'reject' && reason.trim().length < 3) {
      setError('Explain why this payment is being rejected.');
      return;
    }
    lastAction.current = now;
    setBusy(true);
    setError(null);
    try {
      if (action === 'verify') {
        const result = await pool.verifyPayment({ paymentId: selected.id });
        setNotice(`Payment verified. Receipt ${result.receipt_no}.`);
      } else {
        await pool.rejectPayment({ paymentId: selected.id, reason: reason.trim() });
        setNotice('Payment rejected. No ledger entry was created.');
      }
      setSelected(null);
    } catch (cause) {
      setError(friendlyError((cause as Error).message));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PoolPageFrame page={page} title="Verify payments" description="Check submitted deposits against the group’s bank or cash records before accepting them.">
      {!allowed ? (
        <div className="rounded-2xl bg-card p-6 text-center shadow-sm"><ShieldCheck className="mx-auto h-7 w-7 text-muted-foreground" /><p className="mt-3 font-semibold">Officer access required</p><p className="mt-1 text-sm text-muted-foreground">Only treasurers and vice-treasurers can process payments.</p></div>
      ) : pool.isLoading ? (
        <div className="space-y-3" aria-busy="true"><Skeleton className="h-36 rounded-2xl" /><Skeleton className="h-36 rounded-2xl" /></div>
      ) : pool.errors.payments ? (
        <ErrorBox message={pool.errors.payments.message} onRetry={() => void page.retryPool()} />
      ) : (
        <>
          {notice && <div role="status" className="mb-4 rounded-2xl border border-success/30 bg-success/5 p-4 text-sm font-semibold text-foreground">{notice}</div>}
          {submitted.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-8 text-center"><Check className="mx-auto h-7 w-7 text-success" /><p className="mt-3 font-semibold">Nothing awaiting verification</p><p className="mt-1 text-sm text-muted-foreground">New member submissions will appear here.</p></div>
          ) : (
            <ul className="space-y-3">
              {submitted.map((payment) => (
                <li key={payment.id} className="rounded-2xl bg-card p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><p className="truncate font-semibold">{payment.payer_name || 'Member contribution'}</p><p className="mt-1 text-xs text-muted-foreground">Submitted {formatDate(payment.created_at)}</p></div>
                    <p className="shrink-0 text-lg font-extrabold">{formatMoney(payment.amount_minor, currency)}</p>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-xs text-muted-foreground">Method</dt><dd className="mt-0.5 font-semibold">{PAYMENT_METHOD_LABELS[payment.method]}</dd></div><div><dt className="text-xs text-muted-foreground">Reference</dt><dd className="mt-0.5 break-words font-semibold">{payment.reference || 'Not supplied'}</dd></div></dl>
                  {payment.proof_path && <Button variant="secondary" className="mt-4 h-11 w-full rounded-xl" disabled={slipFor !== null} onClick={() => void viewSlip(payment)}>{slipFor === payment.id ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <FileImage className="mr-1.5 h-4 w-4" />}View deposit slip</Button>}
                  {slipError?.id === payment.id && <p role="alert" className="mt-2 text-sm text-destructive">{slipError.message}</p>}
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <Button variant="outline" className="h-11 rounded-xl" disabled={busy} onClick={() => openDialog(payment, 'reject')}><X className="mr-1.5 h-4 w-4" />Reject</Button>
                    <Button className="h-11 rounded-xl" disabled={busy} onClick={() => openDialog(payment, 'verify')}><Check className="mr-1.5 h-4 w-4" />Verify</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) closeDialog(); }}>
        <DialogContent className="w-[calc(100%-2rem)] rounded-2xl">
          <DialogHeader>
            <DialogTitle>{action === 'verify' ? 'Verify this payment?' : 'Reject this payment?'}</DialogTitle>
            <DialogDescription>{action === 'verify' ? 'Confirm the money appears in the group’s records. Verification allocates it, posts the ledger entry, and issues a receipt.' : 'The member will see that the payment was rejected. No ledger entry will be created.'}</DialogDescription>
          </DialogHeader>
          {selected && <div className="rounded-xl bg-muted p-4"><p className="font-semibold">{selected.payer_name || 'Member contribution'}</p><p className="mt-1 text-lg font-extrabold">{formatMoney(selected.amount_minor, currency)}</p><p className="mt-1 text-sm text-muted-foreground">{PAYMENT_METHOD_LABELS[selected.method]}{selected.reference ? ` · ${selected.reference}` : ''}</p></div>}
          {action === 'reject' && <div className="space-y-1.5 text-left"><Label htmlFor="rejection-reason">Reason for rejection</Label><Textarea id="rejection-reason" value={reason} onChange={(event) => setReason(event.target.value)} minLength={3} maxLength={300} required placeholder="Explain what the member needs to correct" className="min-h-24 rounded-xl" /></div>}
          {error && <ErrorBox message={error} />}
          <DialogFooter className="gap-2 sm:space-x-0">
            <Button variant="outline" className="h-11 rounded-xl" disabled={busy} onClick={closeDialog}>Cancel</Button>
            <Button variant={action === 'reject' ? 'destructive' : 'default'} className="h-11 rounded-xl" disabled={busy || (action === 'reject' && reason.trim().length < 3)} onClick={() => void runAction()}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{action === 'verify' ? 'Confirm verification' : 'Confirm rejection'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PoolPageFrame>
  );
}
