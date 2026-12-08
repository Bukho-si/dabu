import { useState } from 'react';
import { NavLink, useSearchParams } from 'react-router-dom';
import { Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BackLink } from '@/v2/components/BackLink';
import { ErrorBox, Shell } from '@/v2/components/Shell';
import { useReports } from '@/v2/lib/reports/useReports';
import { isCommitteeRole } from '@/v2/pages/committee/committee-utils';
import { formatDate, formatMoney } from '@/v2/pages/pool/pool-utils';
import { usePoolPage } from '@/v2/pages/pool/usePoolPage';
import { buildArrearsWhatsApp, groupArrearsByLine } from './arrears-utils';

const TABS = [
  { id: 'trial', label: 'Trial balance' },
  { id: 'cash', label: 'Cash book' },
  { id: 'loans', label: 'Loans' },
  { id: 'arrears', label: 'Defaults' },
  { id: 'audit', label: 'Audit trail' },
] as const;
type Tab = (typeof TABS)[number]['id'];

export default function Reports() {
  const page = usePoolPage();
  const { membership } = page;
  const allowed = membership ? isCommitteeRole(membership.role) : false;
  const reports = useReports(allowed ? membership?.organization_id : undefined);
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.id === params.get('tab'))?.id ?? 'trial') as Tab;
  const currency = membership?.organization.currency ?? 'ZAR';
  const money = (v: number) => formatMoney(v, currency);
  const [copied, setCopied] = useState<string | null>(null);
  const copyArrears = async () => {
    const text = buildArrearsWhatsApp(membership?.organization.name ?? 'Group', reports.arrears, currency);
    try { await navigator.clipboard.writeText(text); setCopied('Copied. Paste it into the WhatsApp group.'); }
    catch { setCopied('Couldn’t copy on this device. Long-press the list instead.'); }
  };
  const groupPath = membership ? `/app/${membership.organization_id}` : '/app';

  const err = { trial: reports.errors.trialBalance, cash: reports.errors.cashBook, loans: reports.errors.outstandingLoans, arrears: reports.errors.arrears, audit: reports.errors.audit }[tab];

  const empty = (text: string) => <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">{text}</p>;

  return (
    <Shell back={<BackLink to={groupPath} label={membership?.organization.name ?? 'Your groups'} />}>
      {page.isResolving ? (
        <div aria-busy="true"><Skeleton className="h-9 w-48" /><Skeleton className="mt-6 h-40 rounded-2xl" /></div>
      ) : page.error ? (
        <ErrorBox message={page.error.message} onRetry={() => void page.refresh()} />
      ) : !membership ? (
        <div className="rounded-2xl bg-card p-6 text-center shadow-sm"><p className="font-semibold">Group not found</p><p className="mt-1 text-sm text-muted-foreground">You’re not a member of this group, or it no longer exists.</p><NavLink to="/app" className="mt-3 inline-block text-sm font-semibold underline">Back to your groups</NavLink></div>
      ) : !allowed ? (
        <div className="rounded-2xl bg-card p-6 shadow-sm"><p className="font-semibold">Committee only</p><p className="mt-1 text-sm leading-6 text-muted-foreground">Treasurer reports are open to the committee. Your own statement is on the group home.</p></div>
      ) : (
        <>
          <header>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{membership.organization.name}</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">Treasurer reports</h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">Read-only. Every figure is worked out by the server from the ledger.</p>
          </header>
          <nav aria-label="Report" className="mt-5 grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1 sm:grid-cols-5">
            {TABS.map((t) => (
              <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setParams({ tab: t.id }, { replace: true })}
                className={`min-h-11 rounded-xl px-2 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tab === t.id ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-card'}`}>{t.label}</button>
            ))}
          </nav>
          <section className="mt-6">
            {reports.isLoading ? (
              <div className="space-y-3" aria-busy="true"><Skeleton className="h-20 rounded-2xl" /><Skeleton className="h-20 rounded-2xl" /></div>
            ) : err ? (
              <ErrorBox message={err.message} />
            ) : tab === 'trial' ? (
              reports.trialBalance.length === 0 ? empty('No accounts yet.') : (
                <ul className="space-y-2">{reports.trialBalance.map((r) => (
                  <li key={r.code} className="rounded-2xl bg-card p-4 shadow-sm">
                    <div className="flex justify-between gap-3"><p className="font-semibold">{r.code} · {r.name}</p><span className="text-xs capitalize text-muted-foreground">{r.type}</span></div>
                    <dl className="mt-2 grid grid-cols-3 gap-2 text-xs"><div><dt className="text-muted-foreground">Debit</dt><dd className="font-semibold">{money(r.debit_minor)}</dd></div><div><dt className="text-muted-foreground">Credit</dt><dd className="font-semibold">{money(r.credit_minor)}</dd></div><div><dt className="text-muted-foreground">Balance</dt><dd className="font-semibold">{money(r.balance_minor)}</dd></div></dl>
                  </li>))}</ul>
              )
            ) : tab === 'cash' ? (
              reports.cashBook.length === 0 ? empty('No cash or bank movements yet.') : (
                <ul className="space-y-2">{reports.cashBook.map((r, i) => (
                  <li key={`${r.entry_date}-${r.account_code}-${i}`} className="flex items-center justify-between gap-3 rounded-2xl bg-card p-4 shadow-sm">
                    <div><p className="font-semibold">{r.memo}</p><p className="text-xs text-muted-foreground">{formatDate(r.entry_date)} · {r.account_code === '1020' ? 'Cash' : 'Bank'}</p></div>
                    <p className={`shrink-0 text-sm font-bold ${r.debit_minor > 0 ? 'text-success' : ''}`}>{r.debit_minor > 0 ? `+ ${money(r.debit_minor)}` : `− ${money(r.credit_minor)}`}</p>
                  </li>))}</ul>
              )
            ) : tab === 'loans' ? (
              reports.outstandingLoans.length === 0 ? empty('No loans on the book.') : (
                <ul className="space-y-2">{reports.outstandingLoans.map((r) => (
                  <li key={r.loan_id} className="rounded-2xl bg-card p-4 shadow-sm">
                    <div className="flex justify-between gap-3"><p className="font-semibold">{r.display_name}</p><span className="text-xs capitalize text-muted-foreground">{r.status}</span></div>
                    <dl className="mt-2 grid grid-cols-2 gap-2 text-xs"><div><dt className="text-muted-foreground">Principal left</dt><dd className="font-semibold">{money(r.remaining_principal_minor)} of {money(r.principal_minor)}</dd></div><div><dt className="text-muted-foreground">Interest left</dt><dd className="font-semibold">{money(r.remaining_interest_minor)} of {money(r.total_interest_minor)}</dd></div><div><dt className="text-muted-foreground">Due</dt><dd className="font-semibold">{formatDate(r.due_on)}</dd></div></dl>
                  </li>))}</ul>
              )
            ) : tab === 'arrears' ? (
              <>
                <Button variant="outline" className="h-11 w-full rounded-xl" onClick={() => void copyArrears()}><Copy className="mr-2 h-4 w-4" />Copy for WhatsApp</Button>
                {copied && <p role="status" className="mt-2 text-xs text-muted-foreground">{copied}</p>}
                <p className="mt-3 text-xs leading-5 text-muted-foreground">Members with unpaid cycles past their due date. Gaps are filled oldest first, week by week.</p>
                {reports.arrears.length === 0 ? <div className="mt-3">{empty('Nobody is behind. Everyone is up to date.')}</div> : groupArrearsByLine(reports.arrears).map((g) => (
                  <section key={g.id ?? 'none'} className="mt-4">
                    <h2 className="mb-2 flex justify-between text-sm font-bold"><span>{g.name} <span className="font-normal text-muted-foreground">· {g.rows.length}</span></span><span>{money(g.total_minor)}</span></h2>
                    <ul className="space-y-2">{g.rows.map((r) => (
                      <li key={r.member_id} className="rounded-2xl bg-card p-4 shadow-sm">
                        <div className="flex justify-between gap-3"><p className="font-semibold">{r.full_name}{r.slots > 1 && <span className="ml-1 text-xs font-normal text-muted-foreground">· {r.slots} slots</span>}</p><p className="shrink-0 font-bold text-destructive">{money(r.total_arrears_minor)}</p></div>
                        <p className="mt-1 text-xs text-muted-foreground">❌ {r.missed_cycles_count} missed: {r.unpaid_cycle_sequences.map((s) => `#${s}`).join(', ')}</p>
                      </li>))}</ul>
                  </section>
                ))}
              </>
            ) : (
              reports.audit.length === 0 ? empty('No activity recorded yet.') : (
                <ul className="space-y-2">{reports.audit.map((r, i) => (
                  <li key={`${r.created_at}-${i}`} className="rounded-2xl bg-card p-4 shadow-sm">
                    <p className="font-semibold">{r.action}</p>
                    <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString()} · {r.entity}</p>
                  </li>))}</ul>
              )
            )}
          </section>
        </>
      )}
    </Shell>
  );
}
