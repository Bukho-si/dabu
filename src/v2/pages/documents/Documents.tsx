import { useState } from 'react';
import { parseInterestRateToBps } from '../stokfella/stokfella-utils';
import { Link } from 'react-router-dom';
import { FileText, Loader2, Plus, Archive, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Shell, ErrorBox } from '@/v2/components/Shell';
import { BackLink } from '@/v2/components/BackLink';
import { friendlyError } from '@/v2/components/countries';
import { useDocuments } from '@/v2/lib/documents/useDocuments';
import type { DocumentKind, GroupDocument, GroupRules } from '@/v2/lib/documents/types';
import { usePoolPage } from '@/v2/pages/pool/usePoolPage';
import { formatDate, formatMoney, parseAmountToMinor } from '@/v2/pages/pool/pool-utils';
import { KINDS, KIND_LABELS, activeByKind, canEditDocuments, canEditRules } from './documents-utils';

export default function Documents() {
  const { membership, isResolving, error, refresh } = usePoolPage();
  const orgId = membership?.organization_id;
  const docs = useDocuments(orgId);
  const [editing, setEditing] = useState<{ kind: DocumentKind; current?: GroupDocument } | null>(null);
  const [reading, setReading] = useState<GroupDocument | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);

  const back = <BackLink to={orgId ? `/app/${orgId}` : '/app'} label={membership?.organization.name ?? 'Your groups'} />;
  if (isResolving) return <Shell back={back}><Skeleton className="h-32 rounded-2xl" /></Shell>;
  if (error) return <Shell back={back}><ErrorBox message={error.message} onRetry={() => void refresh()} /></Shell>;
  if (!membership) {
    return <Shell back={back}><div className="rounded-2xl bg-card p-6 text-center shadow-sm"><p className="font-semibold">Group not found</p><Button asChild variant="outline" className="mt-4 rounded-xl"><Link to="/app">Back to your groups</Link></Button></div></Shell>;
  }

  const currency = membership.organization.currency;
  const canDocs = canEditDocuments(membership.role);
  const canRules = canEditRules(membership.role);
  const active = activeByKind(docs.documents);
  const archived = docs.documents.filter((d) => d.status === 'archived');

  const archive = async (d: GroupDocument) => {
    try { await docs.archiveDocument(d.id); toast.success(`${d.title} archived`); }
    catch (e) { toast.error(friendlyError((e as Error).message)); }
  };

  return (
    <Shell back={back}>
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{membership.organization.name}</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight">Constitution & rules</h1>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">The agreements every member signs up to. Each change makes a new version; old versions are kept.</p>
      </header>

      {docs.isLoading ? (
        <div className="mt-6 space-y-3" aria-busy="true"><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-20 rounded-2xl" /></div>
      ) : (
        <>
          <section className="mt-6 rounded-2xl bg-card p-5 shadow-sm" aria-labelledby="rules-title">
            <div className="flex items-center justify-between gap-3">
              <h2 id="rules-title" className="font-semibold">Contribution rules</h2>
              {canRules && <Button size="sm" variant="outline" className="rounded-xl" onClick={() => setRulesOpen(true)}><Pencil className="mr-1.5 h-4 w-4" />Edit</Button>}
            </div>
            {docs.errors.rules ? <div className="mt-3"><ErrorBox message={docs.errors.rules.message} /></div> : docs.rules && (
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <Fact label="How often" value={docs.rules.cycle_frequency} />
                <Fact label="Amount per member" value={formatMoney(docs.rules.amount_per_member_minor, currency)} />
                <Fact label="Due day" value={docs.rules.due_day ? `Day ${docs.rules.due_day}` : 'Not set'} />
                <Fact label="Grace period" value={`${docs.rules.grace_days} days`} />
                <Fact label="Late penalty" value={formatMoney(docs.rules.late_penalty_minor, currency)} />
                <Fact label="Benefit" value={formatMoney(docs.rules.benefit_minor, currency)} />
                <Fact label="Beneficiary needed" value={docs.rules.beneficiary_required ? 'Yes' : 'No'} />
                <Fact label="Loan cap" value={docs.rules.max_loan_pct_bps != null ? `${docs.rules.max_loan_pct_bps / 100}% of savings` : 'No limit'} />
                <Fact label="Joining fee" value={docs.rules.joining_fee_enabled ? formatMoney(docs.rules.joining_fee_minor ?? 0, currency) : 'Off'} />
                <Fact label="Longest loan" value={docs.rules.max_loan_term_days != null ? `${docs.rules.max_loan_term_days} days` : 'No limit'} />
              </dl>
            )}
          </section>

          {docs.errors.documents ? <div className="mt-4"><ErrorBox message={docs.errors.documents.message} /></div> : (
            <section className="mt-4 grid gap-3" aria-label="Documents">
              {KINDS.map((kind) => {
                const d = active[kind];
                return (
                  <div key={kind} className="rounded-2xl bg-card p-4 shadow-sm">
                    <div className="flex items-start gap-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-accent"><FileText className="h-5 w-5" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{KIND_LABELS[kind]}</p>
                        {d ? (
                          <button className="mt-0.5 block text-left font-semibold underline-offset-4 hover:underline" onClick={() => setReading(d)}>{d.title}</button>
                        ) : <p className="mt-0.5 text-sm text-muted-foreground">None yet</p>}
                        {d && <p className="text-xs text-muted-foreground">Version {d.version} · {formatDate(d.updated_at)}</p>}
                      </div>
                    </div>
                    {canDocs && (
                      <div className="mt-3 flex gap-2">
                        <Button size="sm" className="flex-1 rounded-xl" onClick={() => setEditing({ kind, current: d })}>
                          <Plus className="mr-1.5 h-4 w-4" />{d ? 'New version' : `Add ${KIND_LABELS[kind].toLowerCase()}`}
                        </Button>
                        {d && <Button size="sm" variant="outline" className="rounded-xl" onClick={() => void archive(d)} aria-label={`Archive ${d.title}`}><Archive className="h-4 w-4" /></Button>}
                      </div>
                    )}
                  </div>
                );
              })}
              {archived.length > 0 && (
                <details className="rounded-2xl bg-card p-4 shadow-sm">
                  <summary className="cursor-pointer text-sm font-semibold">Older versions ({archived.length})</summary>
                  <ul className="mt-2 divide-y text-sm">
                    {archived.map((d) => (
                      <li key={d.id}><button className="w-full py-2 text-left" onClick={() => setReading(d)}>{KIND_LABELS[d.kind]} v{d.version} — {d.title}</button></li>
                    ))}
                  </ul>
                </details>
              )}
              {!canDocs && <p className="text-center text-xs text-muted-foreground">Only the chairperson and secretary can change documents.</p>}
            </section>
          )}
        </>
      )}

      <Dialog open={!!reading} onOpenChange={(o) => !o && setReading(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{reading?.title}</DialogTitle><DialogDescription>{reading && `${KIND_LABELS[reading.kind]} · version ${reading.version}`}</DialogDescription></DialogHeader>
          <div className="whitespace-pre-wrap text-sm leading-6">{reading?.content || 'No text.'}</div>
        </DialogContent>
      </Dialog>

      {editing && <DocumentDialog kind={editing.kind} current={editing.current} onClose={() => setEditing(null)} onSave={docs.createDocument} />}
      {rulesOpen && docs.rules && <RulesDialog rules={docs.rules} onClose={() => setRulesOpen(false)} onSave={docs.setRules} />}
    </Shell>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-muted-foreground">{label}</dt><dd className="font-semibold capitalize">{value}</dd></div>;
}

function DocumentDialog({ kind, current, onClose, onSave }: {
  kind: DocumentKind; current?: GroupDocument; onClose: () => void;
  onSave: (a: { kind: DocumentKind; title: string; content: string }) => Promise<string>;
}) {
  const [title, setTitle] = useState(current?.title ?? KIND_LABELS[kind]);
  const [content, setContent] = useState(current?.content ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const save = async () => {
    if (busy || !title.trim()) return;
    setBusy(true); setErr(null);
    try { await onSave({ kind, title: title.trim(), content }); toast.success('Saved as the active version'); onClose(); }
    catch (e) { setErr(friendlyError((e as Error).message)); }
    finally { setBusy(false); }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{current ? 'New version' : `Add ${KIND_LABELS[kind].toLowerCase()}`}</DialogTitle><DialogDescription>Saving replaces the active {KIND_LABELS[kind].toLowerCase()}; the old one is kept as history.</DialogDescription></DialogHeader>
        <div className="space-y-3">
          <div><Label htmlFor="doc-title">Title</Label><Input id="doc-title" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 h-11 rounded-xl" /></div>
          <div><Label htmlFor="doc-content">Text</Label><Textarea id="doc-content" value={content} onChange={(e) => setContent(e.target.value)} rows={12} className="mt-1 rounded-xl" /></div>
          {err && <ErrorBox message={err} />}
          <Button className="h-11 w-full rounded-xl" onClick={save} disabled={busy || !title.trim()}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const toMajor = (m: number) => (m / 100).toFixed(2);
function RulesDialog({ rules, onClose, onSave }: { rules: GroupRules; onClose: () => void; onSave: (r: GroupRules) => Promise<void> }) {
  const [f, setF] = useState({
    cycle_frequency: rules.cycle_frequency, amount: toMajor(rules.amount_per_member_minor), due_day: rules.due_day?.toString() ?? '',
    grace_days: String(rules.grace_days), penalty: toMajor(rules.late_penalty_minor), benefit: toMajor(rules.benefit_minor), beneficiary_required: rules.beneficiary_required,
    loan_pct: rules.max_loan_pct_bps != null ? String(rules.max_loan_pct_bps / 100) : '', loan_days: rules.max_loan_term_days?.toString() ?? '',
    fee_on: rules.joining_fee_enabled ?? false, fee: toMajor(rules.joining_fee_minor ?? 0),
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const money = (v: string) => (v.trim() === '' || /^0+([.,]0+)?$/.test(v.trim()) ? 0 : parseAmountToMinor(v));
  const save = async () => {
    if (busy) return;
    const amount = money(f.amount), penalty = money(f.penalty), benefit = money(f.benefit), fee = money(f.fee);
    if (fee === null) return setErr('Enter the joining fee like 100 or 100.00.');
    if (f.fee_on && !fee) return setErr('Enter a joining fee above zero, or switch it off.');
    const due = f.due_day ? Number(f.due_day) : null;
    const grace = Number(f.grace_days || 0);
    if (amount === null || penalty === null || benefit === null) return setErr('Enter amounts like 50 or 50.00.');
    if (due !== null && (!Number.isInteger(due) || due < 1 || due > 31)) return setErr('Due day must be between 1 and 31.');
    if (!Number.isInteger(grace) || grace < 0) return setErr('Grace period must be 0 or more days.');
    const loanPct = f.loan_pct.trim() === '' ? null : parseInterestRateToBps(f.loan_pct);
    if (f.loan_pct.trim() !== '' && (loanPct === null || loanPct <= 0 || loanPct > 10000)) return setErr('Loan cap must be a percentage above 0 and up to 100, or left empty.');
    const loanDays = f.loan_days.trim() === '' ? null : Number(f.loan_days);
    if (loanDays !== null && (!Number.isInteger(loanDays) || loanDays < 1)) return setErr('Longest loan must be 1 or more days, or left empty.');
    setBusy(true); setErr(null);
    try {
      await onSave({ ...rules, joining_fee_enabled: f.fee_on, joining_fee_minor: f.fee_on ? fee : 0, max_loan_pct_bps: loanPct, max_loan_term_days: loanDays, cycle_frequency: f.cycle_frequency, amount_per_member_minor: amount, due_day: due, grace_days: grace, late_penalty_minor: penalty, benefit_minor: benefit, beneficiary_required: f.beneficiary_required });
      toast.success('Rules updated'); onClose();
    } catch (e) { setErr(friendlyError((e as Error).message)); }
    finally { setBusy(false); }
  };
  const field = (id: keyof typeof f, label: string, mode: 'decimal' | 'numeric') => (
    <div><Label htmlFor={id}>{label}</Label><Input id={id} inputMode={mode} value={f[id] as string} onChange={(e) => setF({ ...f, [id]: e.target.value })} className="mt-1 h-11 rounded-xl" /></div>
  );
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Contribution rules</DialogTitle><DialogDescription>Only the owner and chairperson can change these. Every change is logged.</DialogDescription></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Label>How often</Label>
            <Select value={f.cycle_frequency} onValueChange={(v) => setF({ ...f, cycle_frequency: v })}>
              <SelectTrigger className="mt-1 h-11 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>{['weekly', 'monthly', 'per_event'].map((v) => <SelectItem key={v} value={v}>{v === 'per_event' ? 'Per event' : v[0].toUpperCase() + v.slice(1)}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {field('amount', 'Amount per member', 'decimal')}
          {field('due_day', 'Due day (1–31)', 'numeric')}
          {field('grace_days', 'Grace days', 'numeric')}
          {field('penalty', 'Late penalty', 'decimal')}
          {field('benefit', 'Benefit paid', 'decimal')}
          {field('loan_pct', 'Loan cap (% of savings)', 'decimal')}
          {field('loan_days', 'Longest loan (days)', 'numeric')}
          <p className="col-span-2 text-xs text-muted-foreground">Leave the loan fields empty for no limit.</p>
          <div className="col-span-2 flex items-center justify-between rounded-xl bg-muted p-3"><div><Label htmlFor="fee-on">Joining fee</Label><p className="text-xs text-muted-foreground">New members owe this once when added.</p></div><Switch id="fee-on" checked={f.fee_on} onCheckedChange={(v) => setF({ ...f, fee_on: v })} /></div>
          {f.fee_on && <div className="col-span-2">{field('fee', 'Joining fee amount', 'decimal')}</div>}
          <div className="col-span-2 flex items-center justify-between rounded-xl bg-muted p-3"><Label htmlFor="ben">Beneficiary required</Label><Switch id="ben" checked={f.beneficiary_required} onCheckedChange={(v) => setF({ ...f, beneficiary_required: v })} /></div>
        </div>
        {err && <ErrorBox message={err} />}
        <Button className="h-11 w-full rounded-xl" onClick={save} disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save rules</Button>
      </DialogContent>
    </Dialog>
  );
}
