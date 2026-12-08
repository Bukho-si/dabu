import type { OrgRole } from '@/v2/lib/types';
import type { FuneralEvent, FuneralLine, FuneralSummary } from '@/v2/lib/funeral/types';
import { formatDate, formatMoney } from '@/v2/pages/pool/pool-utils';

export function canManageFuneral(role: OrgRole): boolean {
  return role === 'treasurer' || role === 'vice_treasurer';
}

interface WhatsAppCardInput {
  event: FuneralEvent;
  summary: FuneralSummary;
  lines: FuneralLine[];
  societyName: string;
  currency: string;
  publicUrl: string;
}

/** Uses only server-supplied aggregates; never lists payers, non-payers or arrears. */
export function buildWhatsAppCard({ event, summary, lines, societyName, currency, publicUrl }: WhatsAppCardInput): string {
  const parts = [
    `💐 *${event.title}*`,
    societyName,
    '',
    event.notice_text?.trim() || `The village is supporting the family of ${event.deceased_name}.`,
    '',
    `Contribution: ${formatMoney(event.target_per_member_minor, currency)} per member`,
    `Verified total: ${formatMoney(summary.total_collected_minor, currency)}`,
    `Members who have reached the target: ${summary.paid_members} of ${summary.total_members}`,
  ];

  if (lines.length > 0) {
    parts.push('', '*Line totals*');
    for (const line of lines) {
      parts.push(`• ${line.line_name}: ${formatMoney(line.collected_minor, currency)} — ${line.paid_count}/${line.member_count} at target`);
    }
  }

  if (event.deadline_at) parts.push('', `Deadline: ${formatDate(event.deadline_at)}`);
  parts.push('', `Public tracker and deposit details: ${publicUrl}`);
  return parts.join('\n');
}
