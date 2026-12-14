import { useState } from 'react';
import { FileImage, Loader2, Download } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import type { ActivityRow } from '@/v2/lib/shell/types';
import type { PoolPageState } from '@/v2/pages/pool/usePoolPage';
import { formatDate, formatMoney } from '@/v2/pages/pool/pool-utils';

export function ReceiptDialog({ row, page, onClose }: { row: ActivityRow | null; page: PoolPageState; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [proof, setProof] = useState('');
  const m = page.membership;
  const payment = row?.receipt_no ? page.pool.payments.find((p) => p.receipt_no === row.receipt_no && p.member_id === m?.id) : undefined;
  const viewProof = async () => {
    if (!payment || busy) return;
    setBusy(true); setError('');
    try {
      const { path } = await page.pool.signedProofUrl(payment.id);
      const { data, error: signError } = await supabase.storage.from('payment-proofs').createSignedUrl(path, 300);
      if (signError || !data?.signedUrl) throw new Error('Unable to open this deposit slip.');
      setProof(data.signedUrl);
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to open this deposit slip.'); } finally { setBusy(false); }
  };
  const download = () => {
    if (!row || !m) return;
    const text = [m.organization.name, row.receipt_no ?? 'Activity record', row.kind, formatDate(row.activity_date), formatMoney(row.amount_minor, m.organization.currency), `Direction: ${row.direction}`].join('\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `${row.receipt_no ?? 'dabu-activity'}.txt`; a.click(); URL.revokeObjectURL(url);
  };
  return <Dialog open={Boolean(row)} onOpenChange={(open) => { if (!open) { setProof(''); setError(''); onClose(); } }}><DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl"><DialogHeader><DialogTitle>{row?.receipt_no ?? 'Activity record'}</DialogTitle><DialogDescription>{m?.organization.name}</DialogDescription></DialogHeader>{row && m && <><dl className="divide-y divide-border text-sm"><div className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">Recorded amount</dt><dd className="font-bold">{formatMoney(row.amount_minor, m.organization.currency)}</dd></div><div className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">Date</dt><dd>{formatDate(row.activity_date)}</dd></div><div className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">Type</dt><dd className="capitalize">{row.kind}</dd></div></dl><Button variant="outline" onClick={download}><Download />Download record</Button>{row.proof_available && payment && <Button variant="secondary" disabled={busy} onClick={() => void viewProof()}>{busy ? <Loader2 className="animate-spin" /> : <FileImage />}View deposit slip</Button>}{proof && <a href={proof} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold underline">Open deposit slip</a>}{error && <p role="alert" className="text-sm text-destructive">{error}</p>}</>}</DialogContent></Dialog>;
}
