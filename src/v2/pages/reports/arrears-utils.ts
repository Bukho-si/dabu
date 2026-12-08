import type { ArrearsRow } from '@/v2/lib/reports/types';
import { formatMoney } from '@/v2/pages/pool/pool-utils';

export interface ArrearsLineGroup { id: string | null; name: string; rows: ArrearsRow[]; total_minor: number }

/** Groups server rows by line. The per-line total is a display subtotal of server-computed arrears, not a balance. */
export function groupArrearsByLine(rows: ArrearsRow[]): ArrearsLineGroup[] {
  const map = new Map<string, ArrearsLineGroup>();
  for (const row of rows) {
    const key = row.line_id ?? 'none';
    const group = map.get(key) ?? { id: row.line_id, name: row.line_name ?? 'No line', rows: [], total_minor: 0 };
    group.rows.push(row);
    group.total_minor += row.total_arrears_minor;
    map.set(key, group);
  }
  return [...map.values()];
}

export function buildArrearsWhatsApp(orgName: string, rows: ArrearsRow[], currency: string, today = new Date()): string {
  const date = today.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });
  if (rows.length === 0) return `*${orgName}* — defaults register (${date})\n\n✅ Everyone is up to date.`;
  const parts = [`*${orgName}* — defaults register (${date})`];
  for (const group of groupArrearsByLine(rows)) {
    parts.push('', `*${group.name}*`);
    group.rows.forEach((r, i) => {
      parts.push(`${i + 1}. ${r.full_name} ❌ cycles ${r.unpaid_cycle_sequences.map((s) => `#${s}`).join(', ')} — ${formatMoney(r.total_arrears_minor, currency)}`);
    });
  }
  parts.push('', 'Please pay week by week, oldest first, and talk to the treasurer if you can’t.');
  return parts.join('\n');
}
