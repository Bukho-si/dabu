import { Label } from '@/components/ui/label';
import type { CommitteeMember } from '@/v2/pages/committee/useCommittee';
import { CHANNEL_LABELS, type MoneyChannel } from './stokfella-utils';

const selectClass = 'mt-1 h-12 w-full rounded-xl border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function MemberSelect({ id, value, members, onChange }: { id: string; value: string; members: CommitteeMember[]; onChange: (value: string) => void }) {
  return (
    <div>
      <Label htmlFor={id}>Member</Label>
      <select id={id} className={selectClass} value={value} onChange={(event) => onChange(event.target.value)} required>
        <option value="">Choose a member…</option>
        {members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}
      </select>
    </div>
  );
}

export function ChannelSelect({ id, value, onChange }: { id: string; value: MoneyChannel; onChange: (value: MoneyChannel) => void }) {
  return (
    <div>
      <Label htmlFor={id}>Payment channel</Label>
      <select id={id} className={selectClass} value={value} onChange={(event) => onChange(event.target.value as MoneyChannel)}>
        {(Object.keys(CHANNEL_LABELS) as MoneyChannel[]).map((channel) => <option key={channel} value={channel}>{CHANNEL_LABELS[channel]}</option>)}
      </select>
    </div>
  );
}
