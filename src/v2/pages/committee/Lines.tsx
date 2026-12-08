import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Loader2, MapPin, Plus, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBox } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import { PoolPageFrame } from '@/v2/pages/pool/PoolPageFrame';
import { usePoolPage } from '@/v2/pages/pool/usePoolPage';
import { canManageLines, isCommitteeRole } from './committee-utils';
import { useCommittee } from './useCommittee';

const selectClass = 'mt-1 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function Lines() {
  const page = usePoolPage();
  const role = page.membership?.role;
  const allowed = role ? isCommitteeRole(role) : false;
  const committee = useCommittee(page.ready && allowed ? page.activeOrg?.id : undefined);
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');
  const [lineFilter, setLineFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [savingMember, setSavingMember] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const lastAction = useRef(0);

  const activeMembers = useMemo(() => committee.members.filter((member) => member.status === 'active'), [committee.members]);
  const visibleMembers = useMemo(() => activeMembers.filter((member) => {
    const matchesSearch = member.display_name.toLowerCase().includes(search.trim().toLowerCase());
    const matchesLine = lineFilter === 'all'
      || (lineFilter === 'unassigned' ? member.line_id === null : member.line_id === lineFilter);
    return matchesSearch && matchesLine;
  }), [activeMembers, lineFilter, search]);

  const createLine = (event: FormEvent) => {
    event.preventDefault();
    const value = name.trim();
    const now = Date.now();
    if (!page.membership || !canManageLines(page.membership.role) || busy || now - lastAction.current < 500) return;
    if (value.length < 2) { setError('Enter a line name of at least 2 characters.'); return; }
    lastAction.current = now;
    setBusy(true);
    setError(null);
    setNotice(null);
    void committee.createLine(value).then(() => {
      setName('');
      setShowForm(false);
      setNotice(`${value} created.`);
    }).catch((cause) => setError(friendlyError((cause as Error).message))).finally(() => setBusy(false));
  };

  const assignLine = async (memberId: string, lineId: string | null) => {
    const now = Date.now();
    if (!page.membership || !canManageLines(page.membership.role) || savingMember || now - lastAction.current < 500) return;
    lastAction.current = now;
    setSavingMember(memberId);
    setError(null);
    setNotice(null);
    try {
      await committee.assignLine({ memberId, lineId });
      const member = committee.members.find((item) => item.id === memberId);
      const line = committee.lines.find((item) => item.id === lineId);
      setNotice(`${member?.display_name ?? 'Member'} moved to ${line?.name ?? 'Unassigned'}.`);
    } catch (cause) {
      setError(friendlyError((cause as Error).message));
    } finally {
      setSavingMember(null);
    }
  };

  return (
    <PoolPageFrame page={page} title="Village lines" description="Keep Nkwalini, Sipepa, Mkhethwa and other sections inside one society, with one shared fund.">
      {!allowed || !role ? (
        <div className="rounded-2xl bg-card p-6 text-center shadow-sm"><MapPin className="mx-auto h-7 w-7 text-muted-foreground" /><p className="mt-3 font-semibold">Committee access required</p><p className="mt-1 text-sm text-muted-foreground">Your committee manages village lines and member assignments.</p></div>
      ) : committee.isLoading ? (
        <div className="space-y-3" aria-busy="true"><Skeleton className="h-24 rounded-2xl" /><Skeleton className="h-32 rounded-2xl" /></div>
      ) : (
        <>
          {error && <div className="mb-4"><ErrorBox message={error} /></div>}
          {notice && <p role="status" className="mb-4 rounded-2xl border border-success/30 bg-success/5 p-4 text-sm font-semibold">{notice}</p>}

          {canManageLines(role) && (
            <section className="rounded-2xl bg-card p-5 shadow-sm" aria-labelledby="lines-list-title">
              <div className="flex items-center justify-between gap-3"><div><h2 id="lines-list-title" className="font-bold">Lines in this society</h2><p className="mt-1 text-sm text-muted-foreground">Lines organise people; they do not create separate funds.</p></div><Button variant="outline" size="icon" className="h-11 w-11 shrink-0 rounded-xl" aria-label="Create a line" onClick={() => { setShowForm((value) => !value); setError(null); }}><Plus className="h-5 w-5" /></Button></div>
              {showForm && <form onSubmit={createLine} className="mt-4 rounded-xl bg-muted p-4"><Label htmlFor="line-name">Line name</Label><div className="mt-2 flex gap-2"><Input id="line-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} placeholder="e.g. Nkwalini" className="h-11 rounded-xl" autoFocus /><Button type="submit" className="h-11 rounded-xl" disabled={busy || name.trim().length < 2}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create'}</Button></div></form>}
              {committee.errors.lines ? <div className="mt-4"><ErrorBox message={friendlyError(committee.errors.lines.message)} onRetry={() => void committee.refresh()} /></div> : committee.lines.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed p-5 text-center"><p className="font-semibold">No lines yet</p><p className="mt-1 text-sm text-muted-foreground">Create the village sections your committee uses.</p></div>
              ) : (
                <ul className="mt-4 grid gap-2">{committee.lines.map((line) => <li key={line.id} className="flex items-center justify-between gap-3 rounded-xl bg-muted p-3"><span className="flex min-w-0 items-center gap-2 font-semibold"><MapPin className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="truncate">{line.name}</span></span><span className="shrink-0 text-xs text-muted-foreground">{activeMembers.filter((member) => member.line_id === line.id).length} members</span></li>)}</ul>
              )}
            </section>
          )}

          <section className="mt-6" aria-labelledby="line-assignment-title">
            <h2 id="line-assignment-title" className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Assign members</h2>
            <div className="mt-3 grid grid-cols-2 gap-2"><Input aria-label="Search members" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search names" className="h-11 rounded-xl" /><select aria-label="Filter by line" className="h-11 rounded-xl border border-input bg-background px-3 text-sm" value={lineFilter} onChange={(event) => setLineFilter(event.target.value)}><option value="all">All lines</option><option value="unassigned">Unassigned</option>{committee.lines.map((line) => <option key={line.id} value={line.id}>{line.name}</option>)}</select></div>
            {committee.errors.members ? <div className="mt-4"><ErrorBox message={friendlyError(committee.errors.members.message)} onRetry={() => void committee.refresh()} /></div> : visibleMembers.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed p-6 text-center"><Users className="mx-auto h-6 w-6 text-muted-foreground" /><p className="mt-2 font-semibold">No matching members</p></div>
            ) : (
              <ul className="mt-3 space-y-2">{visibleMembers.map((member) => <li key={member.id} className="rounded-2xl bg-card p-4 shadow-sm"><Label htmlFor={`member-line-${member.id}`} className="font-semibold">{member.display_name}</Label><div className="relative"><select id={`member-line-${member.id}`} className={selectClass} value={member.line_id ?? ''} disabled={!canManageLines(role) || savingMember !== null} onChange={(event) => void assignLine(member.id, event.target.value || null)}><option value="">Unassigned</option>{committee.lines.map((line) => <option key={line.id} value={line.id}>{line.name}</option>)}</select>{savingMember === member.id && <Loader2 className="absolute right-3 top-4 h-4 w-4 animate-spin text-muted-foreground" />}</div></li>)}</ul>
            )}
          </section>
        </>
      )}
    </PoolPageFrame>
  );
}
