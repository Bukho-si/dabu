import { useState } from 'react';
import { useOrg } from '@/v2/lib/org-context';
import { useProfitEarned, useSettlement } from '@/v2/lib/settlement/useSettlement';
import { BackLink } from '@/v2/components/BackLink';
import { ErrorBox, Shell } from '@/v2/components/Shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { isCommitteeRole } from '@/v2/pages/committee/committee-utils';
import { formatMoney } from '@/v2/pages/pool/pool-utils';

const toMinor = (v: string): number => Math.round(Number(v || '0') * 100);

type FieldProps = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  hint?: string;
};

function Field({ label, value, onChange, placeholder, type = 'text', hint }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Input
        type={type}
        inputMode={type === 'number' ? 'decimal' : undefined}
        step={type === 'number' ? '0.01' : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function MutationError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-2 text-xs text-destructive">{message}</p>;
}

export default function SettlementAdmin() {
  const { activeOrg, activeMembership } = useOrg();
  const orgId = activeOrg?.id;
  const role = activeMembership?.role;
  const currency = activeOrg?.currency ?? 'ZAR';
  const committee = role ? isCommitteeRole(role) : false;
  const moneyOfficer = role === 'treasurer' || role === 'vice_treasurer';

  const profit = useProfitEarned(orgId);
  const s = useSettlement(orgId);

  const [loanId, setLoanId] = useState('');
  const [fromMember, setFromMember] = useState('');
  const [toMember, setToMember] = useState('');
  const [slots, setSlots] = useState('1');
  const [transferValue, setTransferValue] = useState('0');
  const [recoverLoan, setRecoverLoan] = useState('');
  const [recoverAmount, setRecoverAmount] = useState('');
  const [collector, setCollector] = useState('');
  const [remitAmount, setRemitAmount] = useState('');
  const [remitChannel, setRemitChannel] = useState('cash');
  const [chargeAmount, setChargeAmount] = useState('');
  const [chargeReason, setChargeReason] = useState('');
  const [interestAmount, setInterestAmount] = useState('');
  const [unallocAmount, setUnallocAmount] = useState('');
  const [unallocRef, setUnallocRef] = useState('');
  const [recDate, setRecDate] = useState(new Date().toISOString().slice(0, 10));
  const [recGross, setRecGross] = useState('');
  const [recCharges, setRecCharges] = useState('');

  if (!committee) {
    return (
      <Shell back={<BackLink to="/app" label="Back" />}>
        <ErrorBox message="This workspace is for committee officers only." />
      </Shell>
    );
  }

  return (
    <Shell back={<BackLink to="/app" label="Back" />}>
      <div className="space-y-5">
        <header>
          <h1 className="text-xl font-bold">Year-end &amp; reconciliation</h1>
          <p className="text-sm text-muted-foreground">
            Settle loans, distribute profit, move slots, and reconcile the bank.
          </p>
        </header>

        <Card>
          <CardHeader>
            <CardTitle>Profit earned</CardTitle>
            <CardDescription>Realised interest + penalties + bank interest, before distribution.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {profit.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading…</p>
            ) : profit.error ? (
              <ErrorBox message={profit.error.message} />
            ) : (
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">Interest</span><p className="font-semibold">{formatMoney(profit.data?.interest_minor ?? 0, currency)}</p></div>
                <div><span className="text-muted-foreground">Penalties</span><p className="font-semibold">{formatMoney(profit.data?.penalties_minor ?? 0, currency)}</p></div>
                <div><span className="text-muted-foreground">Bank interest</span><p className="font-semibold">{formatMoney(profit.data?.bank_interest_minor ?? 0, currency)}</p></div>
                <div><span className="text-muted-foreground">Total</span><p className="font-semibold text-accent">{formatMoney(profit.data?.total_minor ?? 0, currency)}</p></div>
              </div>
            )}
            <Button
              variant="default"
              disabled={!moneyOfficer || s.distributeProfit.isPending}
              onClick={() => s.distributeProfit.mutate()}
            >
              {s.distributeProfit.isPending ? 'Distributing…' : 'Distribute profit (slot-weighted)'}
            </Button>
            {!moneyOfficer && <p className="text-[11px] text-muted-foreground">Only the treasurer can distribute profit.</p>}
            <MutationError message={s.distributeProfit.error?.message} />
          </CardContent>
        </Card>

        {moneyOfficer && (
          <Card>
            <CardHeader>
              <CardTitle>Settle &amp; write off loans</CardTitle>
              <CardDescription>Rule A settles principal from savings and waives interest; Rule B writes off to bad debt.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Loan ID" value={loanId} onChange={setLoanId} placeholder="Loan reference" />
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" disabled={s.settleLoan.isPending || !loanId} onClick={() => s.settleLoan.mutate(loanId)}>
                  {s.settleLoan.isPending ? 'Settling…' : 'Settle from savings (Rule A)'}
                </Button>
                <Button variant="destructive" disabled={s.writeOffLoan.isPending || !loanId} onClick={() => s.writeOffLoan.mutate(loanId)}>
                  {s.writeOffLoan.isPending ? 'Writing off…' : 'Write off (Rule B)'}
                </Button>
              </div>
              <MutationError message={s.settleLoan.error?.message ?? s.writeOffLoan.error?.message} />
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Transfer a slot</CardTitle>
            <CardDescription>Approved by an official; moves the slot's savings value and future obligation.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Field label="From member ID" value={fromMember} onChange={setFromMember} />
            <Field label="To member ID" value={toMember} onChange={setToMember} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Slots" type="number" value={slots} onChange={setSlots} />
              <Field label="Value (R)" type="number" value={transferValue} onChange={setTransferValue} />
            </div>
            <Button disabled={s.transferSlot.isPending || !fromMember || !toMember} onClick={() => s.transferSlot.mutate({ fromMemberId: fromMember, toMemberId: toMember, slots: Number(slots), valueMinor: toMinor(transferValue) })}>
              {s.transferSlot.isPending ? 'Transferring…' : 'Transfer slot'}
            </Button>
            <MutationError message={s.transferSlot.error?.message} />
          </CardContent>
        </Card>

        {moneyOfficer && (
          <Card>
            <CardHeader>
              <CardTitle>Bad-debt recovery</CardTitle>
              <CardDescription>Money the follow-up committee collects from defaulters, then remits to the main.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Loan ID" value={recoverLoan} onChange={setRecoverLoan} />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Amount (R)" type="number" value={recoverAmount} onChange={setRecoverAmount} />
                <Field label="Collector" value={collector} onChange={setCollector} placeholder="Committee name" />
              </div>
              <Button variant="secondary" disabled={s.recoverBadDebt.isPending || !recoverLoan} onClick={() => s.recoverBadDebt.mutate({ loanId: recoverLoan, amountMinor: toMinor(recoverAmount), collector })}>
                {s.recoverBadDebt.isPending ? 'Recording…' : 'Record recovery'}
              </Button>
              <MutationError message={s.recoverBadDebt.error?.message} />

              <div className="grid grid-cols-2 gap-3">
                <Field label="Remit amount (R)" type="number" value={remitAmount} onChange={setRemitAmount} />
                <Field label="Channel" value={remitChannel} onChange={setRemitChannel} placeholder="cash or bank" />
              </div>
              <Button variant="secondary" disabled={s.remitRecovery.isPending || !remitAmount} onClick={() => s.remitRecovery.mutate({ amountMinor: toMinor(remitAmount), channel: remitChannel })}>
                {s.remitRecovery.isPending ? 'Remitting…' : 'Remit to main'}
              </Button>
              <MutationError message={s.remitRecovery.error?.message} />
            </CardContent>
          </Card>
        )}

        {moneyOfficer && (
          <Card>
            <CardHeader>
              <CardTitle>Bank reconciliation</CardTitle>
              <CardDescription>Record fees, bank interest, unidentified deposits, and reconcile a deposit to its net amount.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Bank charge (R)" type="number" value={chargeAmount} onChange={setChargeAmount} />
                <Field label="Reason" value={chargeReason} onChange={setChargeReason} placeholder="Monthly fee, EFT…" />
              </div>
              <Button variant="secondary" disabled={s.recordBankCharge.isPending || !chargeAmount} onClick={() => s.recordBankCharge.mutate({ amountMinor: toMinor(chargeAmount), reason: chargeReason })}>
                {s.recordBankCharge.isPending ? 'Recording…' : 'Record bank charge'}
              </Button>
              <MutationError message={s.recordBankCharge.error?.message} />

              <div className="grid grid-cols-2 gap-3">
                <Field label="Bank interest (R)" type="number" value={interestAmount} onChange={setInterestAmount} />
                <Field label="Unidentified deposit (R)" type="number" value={unallocAmount} onChange={setUnallocAmount} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" disabled={s.recordBankInterest.isPending || !interestAmount} onClick={() => s.recordBankInterest.mutate({ amountMinor: toMinor(interestAmount) })}>
                  {s.recordBankInterest.isPending ? 'Recording…' : 'Record bank interest'}
                </Button>
                <Button variant="secondary" disabled={s.recordUnallocatedDeposit.isPending || !unallocAmount} onClick={() => s.recordUnallocatedDeposit.mutate({ amountMinor: toMinor(unallocAmount), reference: unallocRef })}>
                  {s.recordUnallocatedDeposit.isPending ? 'Recording…' : 'Hold unidentified'}
                </Button>
              </div>
              <MutationError message={s.recordBankInterest.error?.message ?? s.recordUnallocatedDeposit.error?.message} />

              <div className="grid grid-cols-3 gap-3">
                <Field label="Date" type="date" value={recDate} onChange={setRecDate} />
                <Field label="Gross (R)" type="number" value={recGross} onChange={setRecGross} />
                <Field label="Charges (R)" type="number" value={recCharges} onChange={setRecCharges} />
              </div>
              <Button variant="secondary" disabled={s.reconcileDeposit.isPending || !recGross} onClick={() => s.reconcileDeposit.mutate({ statementDate: recDate, grossMinor: toMinor(recGross), chargesMinor: toMinor(recCharges) })}>
                {s.reconcileDeposit.isPending ? 'Reconciling…' : 'Reconcile deposit'}
              </Button>
              <MutationError message={s.reconcileDeposit.error?.message} />
            </CardContent>
          </Card>
        )}
      </div>
    </Shell>
  );
}
