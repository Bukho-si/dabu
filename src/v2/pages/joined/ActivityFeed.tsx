import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { PoolPageState } from '@/v2/pages/pool/usePoolPage';
import { ReceiptDialog } from './ReceiptDialog';
import type { ActivityRow } from '@/v2/lib/shell/types';
import { formatDate, formatMoney } from '@/v2/pages/pool/pool-utils';

export function ActivityFeed({ rows, currency, page }: { rows: ActivityRow[]; currency: string; page?: PoolPageState }) {
  const [selected, setSelected] = useState<ActivityRow | null>(null);
  if (!rows.length) return <p className="border-y border-border py-8 text-center text-sm text-muted-foreground">No recorded activity yet.</p>;
  return <><ul className="divide-y divide-border">
    {rows.map((row, index) => <li key={`${row.receipt_no ?? row.kind}-${row.activity_date}-${index}`} className="flex items-center gap-3 py-4">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${row.direction === 'in' ? 'bg-success/10 text-success' : 'bg-muted text-foreground'}`}>{row.direction === 'in' ? <ArrowDownLeft className="h-5 w-5" /> : <ArrowUpRight className="h-5 w-5" />}</span>
      <div className="min-w-0 flex-1">{page ? <Button variant="link" onClick={() => setSelected(row)} className="h-auto max-w-full justify-start whitespace-normal p-0 text-left text-sm font-semibold capitalize">{row.kind.replace(/_/g, ' ')}</Button> : <p className="truncate text-sm font-semibold capitalize">{row.kind.replace(/_/g, ' ')}</p>}<p className="mt-1 text-xs text-muted-foreground">{formatDate(row.activity_date)}{row.receipt_no ? ` · ${row.receipt_no}` : ''}</p></div>
      <p className={`shrink-0 text-right text-sm font-bold ${row.direction === 'in' ? 'text-success' : 'text-foreground'}`}>{row.direction === 'in' ? '+' : '−'}{formatMoney(row.amount_minor, currency)}</p>
    </li>)}
  </ul>{page && <ReceiptDialog row={selected} page={page} onClose={() => setSelected(null)} />}</>;
}
