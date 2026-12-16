import { useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ErrorBox } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import type { PaymentMethod } from '@/v2/lib/pool/types';
import { PoolPageFrame } from './PoolPageFrame';
import { usePoolPage } from './usePoolPage';
import { PAYMENT_METHOD_LABELS, parseAmountToMinor } from './pool-utils';
import { useGroupsSummary } from '@/v2/lib/shell/useShell';
import { paymentPaused } from '@/v2/pages/joined/navigation';
import { SlipUpload, slipError, uploadSlip } from '@/v2/components/SlipUpload';

export default function Contribute() {
  const page = usePoolPage();
  const { pool, membership } = page;
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('bank');
  const [reference, setReference] = useState('');
  const [slip, setSlip] = useState<File | null>(null);
  const slipRequired = method !== 'cash';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const lastSubmit = useRef(0);
  const currency = membership?.organization.currency ?? 'ZAR';
  const summaries = useGroupsSummary();
  const summary = summaries.data?.find((s) => s.organization_id === membership?.organization_id);
  const paused = Boolean(membership && summary && paymentPaused(membership.organization.template, summary.catch_up_freeze, summary.weeks_behind));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const now = Date.now();
    if (busy || now - lastSubmit.current < 500 || !membership || paused || summaries.isLoading || summaries.error || !summary) return;
    lastSubmit.current = now;
    const amountMinor = parseAmountToMinor(amount);
    if (!amountMinor) {
      setError('Enter an amount greater than zero, with no more than two decimal places.');
      return;
    }
    if (slipRequired && !slip) { setError('Attach your deposit slip so your treasurer can check it.'); return; }
    if (slipError(slip)) return;

    setBusy(true);
    setError(null);
    setSubmitted(false);
    try {
      const proofPath = slip ? await uploadSlip(slip) : undefined;
      await pool.submitPayment({
        proofPath,
        organizationId: membership.organization_id,
        amountMinor,
        method,
        reference: reference.trim() || undefined,
      });
      setAmount('');
      setReference('');
      setSlip(null);
      setSubmitted(true);
    } catch (cause) {
      setError(friendlyError((cause as Error).message));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PoolPageFrame page={page} title="Make a contribution" description="Submit the deposit you made. Your group’s officers will check it before it enters the ledger.">
      {summaries.error && <div className="mb-4"><ErrorBox message={summaries.error.message} onRetry={() => void summaries.refetch()} /></div>}
      {paused && <p role="status" className="mb-4 border-l-4 border-warning bg-warning/10 p-4 text-sm">Your contributions are paused while your treasurer’s catch-up period is open.</p>}
      <form onSubmit={submit} className="rounded-2xl bg-card p-5 shadow-sm">
        <div className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="payment-amount">Amount paid ({currency})</Label>
            <Input id="payment-amount" inputMode="decimal" autoComplete="off" value={amount} onChange={(event) => { setAmount(event.target.value); setSubmitted(false); }} placeholder="e.g. 50.00" required className="h-14 rounded-xl text-lg font-bold" />
            <p className="text-xs text-muted-foreground">Enter the exact amount on your slip — it does not have to be a slot multiple. Use up to two decimal places.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="payment-method">Payment method</Label>
            <select id="payment-method" value={method} onChange={(event) => setMethod(event.target.value as PaymentMethod)} className="h-12 w-full rounded-xl border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((value) => <option key={value} value={value}>{PAYMENT_METHOD_LABELS[value]}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="payment-reference">Deposit reference <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Input id="payment-reference" value={reference} onChange={(event) => setReference(event.target.value)} maxLength={120} placeholder="e.g. your name or bank reference" className="h-12 rounded-xl" />
          </div>
          <SlipUpload file={slip} onChange={(f) => { setSlip(f); setError(null); }} required={slipRequired} disabled={busy} />
        </div>
        {error && <div className="mt-5"><ErrorBox message={error} /></div>}
        <Button type="submit" className="mt-6 h-12 w-full rounded-xl" disabled={busy || paused || summaries.isLoading || Boolean(summaries.error) || !summary || !parseAmountToMinor(amount) || (slipRequired && !slip) || Boolean(slipError(slip))}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}Submit for verification
        </Button>
      </form>
      {submitted && (
        <div role="status" className="mt-4 flex gap-3 rounded-2xl border border-success/30 bg-success/5 p-4 text-sm">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
          <p><span className="font-semibold">Contribution submitted.</span><span className="mt-0.5 block text-muted-foreground">It is awaiting verification and is not yet included in your verified statement.</span></p>
        </div>
      )}
      <p className="mt-5 text-center text-xs leading-5 text-muted-foreground">Submit only money you have already paid. Do not pay to new bank details without confirming them directly with your treasurer.</p>
    </PoolPageFrame>
  );
}
