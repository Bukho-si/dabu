import { useState } from 'react';
import { Copy, Download, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { MemberStatement } from '@/v2/lib/pool/types';
import type { Organization } from '@/v2/lib/types';
import { formatDate, formatMoney } from '@/v2/pages/pool/pool-utils';

export function StatementSummary({ statement: s, org }: { statement: MemberStatement; org: Organization }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const money = (v: number) => formatMoney(v, org.currency);
  const fields = [
    ...(org.template === 'contribution_pool' ? [{ label: 'My savings', value: s.savings_balance_minor }] : []),
    { label: 'Verified contributions', value: s.contributions_minor },
    { label: 'Paid ahead', value: s.advance_credit_minor },
    { label: org.template === 'burial_society' ? 'Outstanding subs' : 'Outstanding contributions', value: s.arrears_minor },
  ];
  const text = [org.name, 'My statement', ...fields.map((f) => `${f.label}: ${money(f.value)}`), ...(org.template === 'contribution_pool' && s.loan_status ? [`Loan principal: ${money(s.principal_outstanding_minor)}`, `Loan interest: ${money(s.interest_outstanding_minor)}`] : [])].join('\n');
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setError(''); } catch { setError('Unable to copy. Download the statement instead.'); } };
  const download = () => { const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = 'dabu-statement.txt'; a.click(); URL.revokeObjectURL(url); };
  return <section aria-label="My statement">
    <div className="mb-4 flex items-center justify-between gap-2"><h2 className="font-bold">My statement</h2><div className="flex gap-1"><Button variant="ghost" size="icon" onClick={() => void copy()} aria-label="Copy statement for WhatsApp" title="Copy statement for WhatsApp">{copied ? <Check /> : <Copy />}</Button><Button variant="ghost" size="icon" onClick={download} aria-label="Download statement" title="Download statement"><Download /></Button></div></div>
    {error && <p role="alert" className="mb-3 text-sm text-destructive">{error}</p>}
    <dl className="divide-y divide-border border-y border-border">{fields.map((f) => <div key={f.label} className="flex items-center justify-between gap-4 py-4"><dt className="text-sm text-muted-foreground">{f.label}</dt><dd className="text-right font-bold">{money(f.value)}</dd></div>)}</dl>
    {org.template === 'contribution_pool' && s.loan_status && <section className="mt-6 border-t border-border pt-5"><h3 className="font-bold">My loan</h3><p className="mt-1 text-xs text-muted-foreground">Separate from your savings</p><dl className="mt-4 grid grid-cols-2 gap-4 text-sm"><div><dt className="text-muted-foreground">Principal owed</dt><dd className="mt-1 font-bold">{money(s.principal_outstanding_minor)}</dd></div><div><dt className="text-muted-foreground">Interest owed</dt><dd className="mt-1 font-bold">{money(s.interest_outstanding_minor)}</dd></div><div><dt className="text-muted-foreground">Due date</dt><dd className="mt-1 font-semibold">{s.loan_due_on ? formatDate(s.loan_due_on) : '—'}</dd></div><div><dt className="text-muted-foreground">Status</dt><dd className={`mt-1 font-semibold ${s.loan_is_overdue ? 'text-destructive' : ''}`}>{s.loan_is_overdue ? 'Overdue' : s.loan_status}</dd></div></dl></section>}
  </section>;
}
