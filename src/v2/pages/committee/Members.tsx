import { useRef, useState, type FormEvent } from 'react';
import { Check, Loader2, Shield, UserPlus, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { ErrorBox } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import { ROLE_LABELS } from '@/v2/lib/types';
import { useRegister } from '@/v2/lib/register/useRegister';
import { PoolPageFrame } from '@/v2/pages/pool/PoolPageFrame';
import { usePoolPage } from '@/v2/pages/pool/usePoolPage';
import { formatDate } from '@/v2/pages/pool/pool-utils';
import { canOpenCycle } from '../pool/pool-utils';
import { ASSIGNABLE_ROLES, canAssignRoles, canManageMembership, canSetRegisterPrivacy, canSuspendMembers, isCommitteeRole, type AssignableRole } from './committee-utils';
import { useCommittee, type JoinRequest } from './useCommittee';

const selectClass = 'mt-1 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function Members() {
  const page = usePoolPage();
  const role = page.membership?.role;
  const allowed = role ? isCommitteeRole(role) : false;
  const organizationId = page.ready && allowed ? page.activeOrg?.id : undefined;
  const committee = useCommittee(organizationId);
  const canAdd = role ? canManageMembership(role) : false;
  const reg = useRegister(canAdd ? organizationId : undefined);
  const [showAdd, setShowAdd] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<JoinRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [lineChoices, setLineChoices] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const lastAction = useRef(0);

  const perform = async (key: string, action: () => Promise<void>) => {
    const now = Date.now();
    if (busy || now - lastAction.current < 500) return;
    lastAction.current = now;
    setBusy(key);
    setError(null);
    setNotice(null);
    try { await action(); } catch (cause) { setError(friendlyError((cause as Error).message)); } finally { setBusy(null); }
  };

  return (
    <PoolPageFrame page={page} title="Members & committee" description="Keep the membership book, join requests, committee roles and register privacy in one place.">
      {!allowed || !role ? (
        <div className="rounded-2xl bg-card p-6 text-center shadow-sm"><Users className="mx-auto h-7 w-7 text-muted-foreground" /><p className="mt-3 font-semibold">Committee access required</p><p className="mt-1 text-sm text-muted-foreground">Your personal contribution record remains available under Register and Statement.</p></div>
      ) : committee.isLoading ? (
        <div className="space-y-3" aria-busy="true"><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /></div>
      ) : (
        <>
          {error && <div className="mb-4"><ErrorBox message={error} /></div>}
          {notice && <p role="status" className="mb-4 rounded-2xl border border-success/30 bg-success/5 p-4 text-sm font-semibold">{notice}</p>}

          {canAdd && <Button className="h-12 w-full rounded-xl" onClick={() => { setShowAdd(true); setError(null); }}><UserPlus className="mr-2 h-4 w-4" />Add member</Button>}

          {canSetRegisterPrivacy(role) && <section className="mt-5 rounded-2xl bg-card p-5 shadow-sm" aria-labelledby="privacy-title"><div className="flex items-start gap-3"><Shield className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" /><div><h2 id="privacy-title" className="font-bold">Register privacy</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">Safe view shows ordinary members only their own row. Full transparency opens the complete sheet to every member.</p></div></div><div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-muted p-1"><Button variant={committee.registerPrivacy === 'safe' ? 'default' : 'ghost'} className="h-11 rounded-lg" aria-pressed={committee.registerPrivacy === 'safe'} disabled={busy !== null} onClick={() => void perform('privacy', async () => { await committee.setPrivacy('safe'); setNotice('Safe view is on. Members see only their own row.'); })}>Safe view</Button><Button variant={committee.registerPrivacy === 'full_transparency' ? 'default' : 'ghost'} className="h-11 rounded-lg" aria-pressed={committee.registerPrivacy === 'full_transparency'} disabled={busy !== null} onClick={() => void perform('privacy', async () => { await committee.setPrivacy('full_transparency'); setNotice('Full transparency is on. Members can see the full register.'); })}>Full transparency</Button></div>{committee.errors.privacy && <div className="mt-3"><ErrorBox message={friendlyError(committee.errors.privacy.message)} onRetry={() => void committee.refresh()} /></div>}</section>}

          <section className="mt-6" aria-labelledby="join-requests-title">
            <h2 id="join-requests-title" className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Join requests</h2>
            {committee.errors.requests ? <div className="mt-3"><ErrorBox message={friendlyError(committee.errors.requests.message)} onRetry={() => void committee.refresh()} /></div> : committee.requests.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed p-6 text-center"><Check className="mx-auto h-6 w-6 text-success" /><p className="mt-2 font-semibold">No pending requests</p></div>
            ) : canManageMembership(role) ? (
              <ul className="mt-3 space-y-3">{committee.requests.map((request) => <li key={request.id} className="rounded-2xl bg-card p-5 shadow-sm"><p className="font-semibold">{request.display_name || 'New member'}</p><p className="mt-1 text-xs text-muted-foreground">Requested {formatDate(request.requested_at)}{request.phone ? ` · ${request.phone}` : ''}</p><Label htmlFor={`request-line-${request.id}`} className="mt-4 block text-xs">Assign to a line (optional)</Label><select id={`request-line-${request.id}`} className={selectClass} value={lineChoices[request.id] ?? ''} onChange={(event) => setLineChoices((current) => ({ ...current, [request.id]: event.target.value }))}><option value="">Unassigned</option>{committee.lines.map((line) => <option key={line.id} value={line.id}>{line.name}</option>)}</select><div className="mt-3 grid grid-cols-2 gap-2"><Button variant="outline" className="h-11 rounded-xl" disabled={busy !== null} onClick={() => { setRejectTarget(request); setRejectReason(''); setError(null); }}><X className="mr-1.5 h-4 w-4" />Reject</Button><Button className="h-11 rounded-xl" disabled={busy !== null} onClick={() => void perform(`approve-${request.id}`, async () => { await committee.approveRequest({ requestId: request.id, lineId: lineChoices[request.id] || null }); setNotice(`${request.display_name || 'Member'} approved.`); })}>{busy === `approve-${request.id}` ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Check className="mr-1.5 h-4 w-4" />}Approve</Button></div></li>)}</ul>
            ) : <p className="mt-3 text-sm text-muted-foreground">Secretaries and chairpersons review these requests.</p>}
          </section>

          <section className="mt-6" aria-labelledby="member-list-title">
            <h2 id="member-list-title" className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Membership book</h2>
            {committee.errors.members ? <div className="mt-3"><ErrorBox message={friendlyError(committee.errors.members.message)} onRetry={() => void committee.refresh()} /></div> : committee.members.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed p-6 text-center"><p className="font-semibold">No members yet</p></div>
            ) : (
              <ul className="mt-3 space-y-3">{committee.members.map((member) => {
                const line = committee.lines.find((item) => item.id === member.line_id);
                const actionKey = `member-${member.id}`;
                return <li key={member.id} className="rounded-2xl bg-card p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate font-semibold">{member.display_name}</p><p className="mt-1 text-xs text-muted-foreground">{ROLE_LABELS[member.role]} · {line?.name ?? 'Unassigned'}</p></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${member.status === 'active' ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}`}>{member.status === 'active' ? 'Active' : member.status === 'suspended' ? 'Suspended' : 'Left'}</span></div>
                  {canAssignRoles(role) && member.role !== 'owner' && member.status === 'active' && <div className="mt-4"><Label htmlFor={`role-${member.id}`} className="text-xs">Committee role</Label><select id={`role-${member.id}`} className={selectClass} value={member.role} disabled={busy !== null} onChange={(event) => { const nextRole = event.target.value as AssignableRole; void perform(`role-${member.id}`, async () => { await committee.assignRole({ memberId: member.id, role: nextRole }); setNotice(`${member.display_name} is now ${ROLE_LABELS[nextRole]}.`); }); }}>{ASSIGNABLE_ROLES.map((item) => <option key={item} value={item}>{ROLE_LABELS[item]}</option>)}</select></div>}
                  {canOpenCycle(role) && member.status === 'active' && <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-muted p-3"><div><p className="text-sm font-semibold">Slots</p><p className="text-xs text-muted-foreground">Pays and is paid per slot</p></div><div className="flex items-center gap-2"><Button variant="outline" size="icon" className="h-11 w-11 rounded-xl" aria-label={`Fewer slots for ${member.display_name}`} disabled={busy !== null || (member.slots ?? 1) <= 1} onClick={() => void perform(`slots-${member.id}`, async () => { const next = (member.slots ?? 1) - 1; await committee.setSlots({ memberId: member.id, slots: next }); setNotice(`${member.display_name} now holds ${next} slot${next === 1 ? '' : 's'}.`); })}>−</Button><span className="w-6 text-center font-bold" aria-live="polite">{member.slots ?? 1}</span><Button variant="outline" size="icon" className="h-11 w-11 rounded-xl" aria-label={`More slots for ${member.display_name}`} disabled={busy !== null} onClick={() => void perform(`slots-${member.id}`, async () => { const next = (member.slots ?? 1) + 1; await committee.setSlots({ memberId: member.id, slots: next }); setNotice(`${member.display_name} now holds ${next} slots.`); })}>+</Button></div></div>}
                  {canSuspendMembers(role) && member.role !== 'owner' && member.status !== 'left' && <Button variant="outline" className="mt-4 h-11 w-full rounded-xl" disabled={busy !== null} onClick={() => void perform(actionKey, async () => { if (member.status === 'active') { await committee.suspendMember(member.id); setNotice(`${member.display_name} suspended.`); } else { await committee.reinstateMember(member.id); setNotice(`${member.display_name} reinstated.`); } })}>{busy === actionKey && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{member.status === 'active' ? 'Suspend member' : 'Reinstate member'}</Button>}
                </li>;
              })}</ul>
            )}
          </section>
        </>
      )}

      <AddMemberDialog open={showAdd} busy={busy === 'add'} onClose={() => setShowAdd(false)} onAdd={async (name, phone) => {
        await perform('add', async () => { await reg.addMember({ name, phone: phone || undefined }); await committee.refresh(); setNotice(`${name} added.`); setShowAdd(false); });
      }} />

      <Dialog open={Boolean(rejectTarget)} onOpenChange={(open) => { if (!open && !busy) setRejectTarget(null); }}>
        <DialogContent className="w-[calc(100%-2rem)] rounded-2xl"><DialogHeader><DialogTitle>Reject this join request?</DialogTitle><DialogDescription>Explain what the applicant needs to know. This does not affect any existing membership.</DialogDescription></DialogHeader><Label htmlFor="join-reject-reason">Reason</Label><Textarea id="join-reject-reason" value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} minLength={3} maxLength={300} className="min-h-24 rounded-xl" /><DialogFooter className="gap-2 sm:space-x-0"><Button variant="outline" className="h-11 rounded-xl" disabled={busy !== null} onClick={() => setRejectTarget(null)}>Cancel</Button><Button variant="destructive" className="h-11 rounded-xl" disabled={busy !== null || rejectReason.trim().length < 3} onClick={() => { if (!rejectTarget) return; const target = rejectTarget; void perform(`reject-${target.id}`, async () => { await committee.rejectRequest({ requestId: target.id, reason: rejectReason.trim() }); setRejectTarget(null); setNotice('Join request rejected.'); }); }}>Confirm rejection</Button></DialogFooter></DialogContent>
      </Dialog>
    </PoolPageFrame>
  );
}

function AddMemberDialog({ open, busy, onClose, onAdd }: { open: boolean; busy: boolean; onClose: () => void; onAdd: (name: string, phone: string) => Promise<void> }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = name.trim();
    if (value.length < 2) { setError('Enter a name of at least 2 characters.'); return; }
    setError(null);
    void onAdd(value, phone.trim());
  };
  return <Dialog open={open} onOpenChange={(next) => { if (!next && !busy) onClose(); }}><DialogContent className="w-[calc(100%-2rem)] rounded-2xl"><DialogHeader><DialogTitle>Add member</DialogTitle><DialogDescription>Add an elder or offline member by name. They do not need a login.</DialogDescription></DialogHeader><form onSubmit={submit} className="space-y-4"><div><Label htmlFor="committee-member-name">Full name</Label><Input id="committee-member-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} className="mt-1 h-12 rounded-xl" autoFocus /></div><div><Label htmlFor="committee-member-phone">Phone (optional)</Label><Input id="committee-member-phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-1 h-12 rounded-xl" /></div>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button type="submit" className="h-12 w-full rounded-xl" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Add member</Button></form></DialogContent></Dialog>;
}
