import { CalendarHeart, Siren, type LucideIcon } from 'lucide-react';
import type { FuneralKind } from '@/v2/lib/funeral/types';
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

export const EVENT_KIND_COPY: Record<FuneralKind, { label: string; noun: string; icon: LucideIcon; personLabel: string; contactLabel: string; titlePlaceholder: string; tagline: (name: string) => string }> = {
  funeral: { label: 'Funeral', noun: 'funeral event', icon: CalendarHeart, personLabel: 'Deceased person’s name', contactLabel: 'Family contact', titlePlaceholder: 'Funeral for Mr Ndlovu', tagline: (n) => `In loving memory of ${n}` },
  emergency: { label: 'Emergency', noun: 'emergency collection', icon: Siren, personLabel: 'Who is being helped', contactLabel: 'Contact person', titlePlaceholder: 'Accident help for Sipho', tagline: (n) => `Community help for ${n}` },
};

export function eventKindCopy(kind: FuneralKind | null | undefined) {
  return EVENT_KIND_COPY[kind ?? 'funeral'];
}
