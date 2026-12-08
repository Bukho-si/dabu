import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarHeart, Check, ChevronRight, Copy, ExternalLink, HandCoins, HeartHandshake, Loader2, MessageCircle, Plus, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { ErrorBox } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import { useFuneral } from '@/v2/lib/funeral/useFuneral';
import type { FuneralEvent } from '@/v2/lib/funeral/types';
import { PoolPageFrame } from '@/v2/pages/pool/PoolPageFrame';
import { usePoolPage } from '@/v2/pages/pool/usePoolPage';
import { formatDate, formatMoney } from '@/v2/pages/pool/pool-utils';
import { isCommitteeRole } from '@/v2/pages/committee/committee-utils';
import { useCommittee, type CommitteeMember } from '@/v2/pages/committee/useCommittee';
import { buildWhatsAppCard, canManageFuneral, eventKindCopy } from './funeral-utils';
import { OpenEventDialog } from './OpenEventDialog';
import { ContributionDialog } from './ContributionDialog';
import { DisburseDialog } from './DisburseDialog';

const selectClass = 'h-11 w-full rounded-xl border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function Funeral() {
  const page = usePoolPage();
  const role = page.membership?.role;
  const canManage = role ? canManageFuneral(role) : false;
  const committeeRole = role ? isCommitteeRole(role) : false;
  const organizationId = page.ready ? page.activeOrg?.id : undefined;
  const [selectedEventId, setSelectedEventId] = useState<string>();
  const funeral = useFuneral(organizationId, committeeRole ? selectedEventId : undefined);
  const committee = useCommittee(canManage ? organizationId : undefined);
  const [showOpen, setShowOpen] = useState(false);
  const [contributionMember, setContributionMember] = useState<CommitteeMember | null>(null);
  const [showDisburse, setShowDisburse] = useState(false);
  const [showClose, setShowClose] = useState(false);
  const [whatsAppCard, setWhatsAppCard] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [lineFilter, setLineFilter] = useState('all');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const lastClose = useRef(0);
  const currency = page.membership?.organization.currency ?? 'ZAR';

  useEffect(() => {
    if (selectedEventId && funeral.events.some((event) => event.id === selectedEventId)) return;
    const next = funeral.activeEvent ?? funeral.events[0];
    if (next) setSelectedEventId(next.id);
  }, [funeral.activeEvent, funeral.events, selectedEventId]);

  const selectedEvent = funeral.events.find((event) => event.id === selectedEventId) ?? funeral.activeEvent ?? funeral.events[0] ?? null;
  const activeMembers = useMemo(() => committee.members.filter((member) => member.status === 'active'), [committee.members]);
  const visibleMembers = useMemo(() => activeMembers.filter((member) => {
    const matchesSearch = member.display_name.toLowerCase().includes(search.trim().toLowerCase());
    const matchesLine = lineFilter === 'all' || (lineFilter === 'unassigned' ? member.line_id === null : member.line_id === lineFilter);
    return matchesSearch && matchesLine;
  }), [activeMembers, lineFilter, search]);

  const closeEvent = async () => {
    const now = Date.now();
    if (!selectedEvent || closing || now - lastClose.current < 500) return;
    lastClose.current = now;
    setClosing(true);
    setError(null);
    try {
      await funeral.close(selectedEvent.id);
      setShowClose(false);
      setNotice('Funeral event closed. Its verified history remains available.');
    } catch (cause) {
      setError(friendlyError((cause as Error).message));
    } finally {
      setClosing(false);
    }
  };

  return (
    <PoolPageFrame page={page} title="Community collections" description="Funerals and emergencies: one shared fund, collected line by line and handed over with a clear record.">
      {funeral.errors.events ? (
        <ErrorBox message={friendlyError(funeral.errors.events.message)} onRetry={() => window.location.reload()} />
      ) : funeral.events.length === 0 && funeral.isLoading ? (
        <div className="space-y-3" aria-busy="true"><Skeleton className="h-36 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /></div>
      ) : (
        <>
          {error && <div className="mb-4"><ErrorBox message={error} /></div>}
          {notice && <p role="status" className="mb-4 rounded-2xl border border-success/30 bg-success/5 p-4 text-sm font-semibold">{notice}</p>}
          {canManage && <Button className="h-12 w-full rounded-xl" onClick={() => { setShowOpen(true); setNotice(null); }}><Plus className="mr-2 h-4 w-4" />Open funeral or emergency</Button>}

          {funeral.events.length > 1 && <div className="mt-4"><label htmlFor="funeral-event" className="mb-1 block text-xs font-semibold text-muted-foreground">Collection</label><select id="funeral-event" className={selectClass} value={selectedEvent?.id ?? ''} onChange={(event) => { setSelectedEventId(event.target.value); setNotice(null); setError(null); }}>{funeral.events.map((event) => <option key={event.id} value={event.id}>{eventKindCopy(event.kind).label}: {event.title} · {event.status}</option>)}</select></div>}

          {!selectedEvent ? (
            <div className="mt-5 rounded-2xl border border-dashed p-8 text-center"><CalendarHeart className="mx-auto h-8 w-8 text-muted-foreground" /><p className="mt-3 font-semibold">No collection open</p><p className="mt-1 text-sm leading-6 text-muted-foreground">{canManage ? 'Open a funeral or emergency collection when the committee announces one.' : 'Your treasurer will open an event when a collection begins.'}</p></div>
          ) : (
            <>
              <EventHeader event={selectedEvent} currency={currency} />
              {committeeRole && funeral.errors.summary && <div className="mt-4"><ErrorBox message={friendlyError(funeral.errors.summary.message)} onRetry={() => window.location.reload()} /></div>}
              {committeeRole && funeral.summary && <section className="mt-4 grid grid-cols-2 gap-3" aria-label="Village funeral tracker"><div className="rounded-2xl bg-card p-4 shadow-sm"><p className="text-xs text-muted-foreground">Verified village total</p><p className="mt-1 text-xl font-extrabold">{formatMoney(funeral.summary.total_collected_minor, currency)}</p></div><div className="rounded-2xl bg-card p-4 shadow-sm"><p className="text-xs text-muted-foreground">Members at target</p><p className="mt-1 text-xl font-extrabold">{funeral.summary.paid_members}/{funeral.summary.total_members}</p></div></section>}

              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button asChild variant="outline" className="h-11 rounded-xl"><Link to={`/f/${selectedEvent.public_token}`}><ExternalLink className="mr-1.5 h-4 w-4" />Public page</Link></Button>
                <Button variant="outline" className="h-11 rounded-xl" disabled={!funeral.summary} onClick={() => { if (!funeral.summary || !page.membership) return; setWhatsAppCard(buildWhatsAppCard({ event: selectedEvent, summary: funeral.summary, lines: funeral.lines, societyName: page.membership.organization.name, currency, publicUrl: `${window.location.origin}/f/${selectedEvent.public_token}` })); }}><MessageCircle className="mr-1.5 h-4 w-4" />WhatsApp card</Button>
              </div>

              {committeeRole && funeral.lines.length > 0 && <section className="mt-6" aria-labelledby="funeral-line-totals"><h2 id="funeral-line-totals" className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Line tracker</h2><ul className="mt-3 space-y-2">{funeral.lines.map((line) => <li key={line.line_id ?? 'unassigned'} className="rounded-2xl bg-card p-4 shadow-sm"><div className="flex items-center justify-between gap-3"><div><p className="font-semibold">{line.line_name}</p><p className="mt-1 text-xs text-muted-foreground">{line.paid_count}/{line.member_count} members at target</p></div><p className="shrink-0 font-extrabold">{formatMoney(line.collected_minor, currency)}</p></div></li>)}</ul></section>}

              {selectedEvent.status === 'collecting' && canManage && <section className="mt-6" aria-labelledby="cash-sheet-title"><div className="flex items-center justify-between gap-3"><div><h2 id="cash-sheet-title" className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Line cash sheet</h2><p className="mt-1 text-xs text-muted-foreground">Credit goes to the member, even when someone else pays.</p></div><HandCoins className="h-5 w-5 text-muted-foreground" /></div><div className="mt-3 grid grid-cols-2 gap-2"><Input aria-label="Search funeral members" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search names" className="h-11 rounded-xl" /><select aria-label="Filter cash sheet by line" className={selectClass} value={lineFilter} onChange={(event) => setLineFilter(event.target.value)}><option value="all">All lines</option><option value="unassigned">Unassigned</option>{committee.lines.map((line) => <option key={line.id} value={line.id}>{line.name}</option>)}</select></div>
                {committee.errors.members ? <div className="mt-3"><ErrorBox message={friendlyError(committee.errors.members.message)} onRetry={() => void committee.refresh()} /></div> : visibleMembers.length === 0 ? <div className="mt-3 rounded-2xl border border-dashed p-6 text-center"><Users className="mx-auto h-6 w-6 text-muted-foreground" /><p className="mt-2 font-semibold">No matching active members</p><p className="mt-1 text-sm text-muted-foreground">Add members or assign their line first.</p></div> : <ul className="mt-3 space-y-2">{visibleMembers.map((member) => <li key={member.id} className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-sm"><div className="min-w-0 flex-1"><p className="truncate font-semibold">{member.display_name}</p><p className="mt-1 text-xs text-muted-foreground">{committee.lines.find((line) => line.id === member.line_id)?.name ?? 'Unassigned'}</p></div><Button variant="outline" className="h-10 shrink-0 rounded-xl" onClick={() => { setContributionMember(member); setNotice(null); setError(null); }}>Record<ChevronRight className="ml-1 h-4 w-4" /></Button></li>)}</ul>}
              </section>}

              {canManage && selectedEvent.status === 'collecting' && <Button className="mt-6 h-12 w-full rounded-xl" onClick={() => { setShowDisburse(true); setError(null); }}><HeartHandshake className="mr-2 h-4 w-4" />Record family handover</Button>}
              {canManage && selectedEvent.status === 'disbursed' && <Button variant="outline" className="mt-6 h-12 w-full rounded-xl" onClick={() => setShowClose(true)}>Close funeral event</Button>}
              {selectedEvent.status !== 'collecting' && <div className="mt-5 rounded-2xl bg-card p-5 shadow-sm"><p className="text-sm text-muted-foreground">Handed over to</p><p className="mt-1 font-semibold">{selectedEvent.disbursed_to_name || 'Family recipient'}</p><p className="mt-2 text-lg font-extrabold">{formatMoney(selectedEvent.disbursed_amount_minor, currency)}</p>{selectedEvent.disbursed_at && <p className="mt-1 text-xs text-muted-foreground">{formatDate(selectedEvent.disbursed_at)}{selectedEvent.disbursement_reference ? ` · ${selectedEvent.disbursement_reference}` : ''}</p>}</div>}
            </>
          )}
        </>
      )}

      {page.membership && <OpenEventDialog open={showOpen} currency={currency} onClose={() => setShowOpen(false)} onOpen={funeral.openEvent} organizationId={page.membership.organization_id} onDone={(id) => { setShowOpen(false); setSelectedEventId(id); setNotice('Funeral event opened. You can now record contributions.'); }} />}
      {selectedEvent && <ContributionDialog member={contributionMember} event={selectedEvent} currency={currency} onClose={() => setContributionMember(null)} onRecord={funeral.recordContribution} organizationId={page.membership?.organization_id ?? ''} onDone={(receipt, memberName) => { setContributionMember(null); setNotice(`${memberName} credited. Receipt ${receipt}.`); }} />}
      {selectedEvent && <DisburseDialog open={showDisburse} event={selectedEvent} currency={currency} onClose={() => setShowDisburse(false)} onDisburse={funeral.disburse} onDone={(recipient) => { setShowDisburse(false); setNotice(`Family handover to ${recipient} recorded.`); }} />}

      <Dialog open={showClose} onOpenChange={(open) => { if (!open && !closing) setShowClose(false); }}><DialogContent className="w-[calc(100%-2rem)] rounded-2xl"><DialogHeader><DialogTitle>Close this funeral event?</DialogTitle><DialogDescription>Closing preserves the collection and handover history. A closed event cannot accept new contributions.</DialogDescription></DialogHeader><DialogFooter className="gap-2 sm:space-x-0"><Button variant="outline" className="h-11 rounded-xl" disabled={closing} onClick={() => setShowClose(false)}>Cancel</Button><Button className="h-11 rounded-xl" disabled={closing} onClick={() => void closeEvent()}>{closing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Close event</Button></DialogFooter></DialogContent></Dialog>
      <WhatsAppDialog text={whatsAppCard} onClose={() => setWhatsAppCard(null)} />
    </PoolPageFrame>
  );
}

function EventHeader({ event, currency }: { event: FuneralEvent; currency: string }) {
  return <section className="mt-5 rounded-2xl bg-primary p-5 text-primary-foreground shadow-lg"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-accent">{event.status === 'collecting' ? 'Collecting' : event.status === 'disbursed' ? 'Handed over' : 'Closed'}</p><h2 className="mt-1 text-xl font-extrabold">{event.title}</h2><p className="mt-1 text-sm text-primary-foreground/70">{eventKindCopy(event.kind).tagline(event.deceased_name)}</p></div><KindBadge kind={event.kind} /></div><dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-primary-foreground/60">Per member</dt><dd className="mt-0.5 font-semibold">{formatMoney(event.target_per_member_minor, currency)}</dd></div><div><dt className="text-primary-foreground/60">Deadline</dt><dd className="mt-0.5 font-semibold">{event.deadline_at ? formatDate(event.deadline_at) : 'Not set'}</dd></div></dl>{event.notice_text && <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-primary-foreground/80">{event.notice_text}</p>}</section>;
}

function WhatsAppDialog({ text, onClose }: { text: string | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { if (!text) return; await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  const share = async () => { if (text && navigator.share) await navigator.share({ text }); };
  return <Dialog open={Boolean(text)} onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="w-[calc(100%-2rem)] rounded-2xl"><DialogHeader><DialogTitle>WhatsApp village update</DialogTitle><DialogDescription>Only verified totals and the public link are included. No arrears or non-payer names.</DialogDescription></DialogHeader><Textarea value={text ?? ''} readOnly className="max-h-72 min-h-52 rounded-xl text-sm" aria-label="WhatsApp summary" /><DialogFooter className="gap-2 sm:space-x-0">{typeof navigator !== 'undefined' && 'share' in navigator && <Button variant="outline" className="h-11 rounded-xl" onClick={() => void share()}>Share</Button>}<Button className="h-11 rounded-xl" onClick={() => void copy()}>{copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}{copied ? 'Copied' : 'Copy update'}</Button></DialogFooter></DialogContent></Dialog>;
}

function KindBadge({ kind }: { kind: FuneralEvent['kind'] }) {
  const copy = eventKindCopy(kind);
  const Icon = copy.icon;
  return <span className="flex shrink-0 flex-col items-center gap-1 text-accent"><Icon className="h-6 w-6" aria-hidden="true" /><span className="text-[10px] font-bold uppercase tracking-wider">{copy.label}</span></span>;
}
