import { useRef, useState } from 'react';
import { Check, Loader2, UserCheck, X } from 'lucide-react';
import { useIsFetching } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBox } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import type { OperatorRequest } from '@/v2/lib/platform/types';
import { formatPlatformDate } from './platform-utils';
import { usePlatformPage } from './PlatformLayout';
import { useAuth } from '@/hooks/useAuth';
import { operatorAccess } from './operator-access';

export default function Approvals() {
  const platform = usePlatformPage();
  const { user } = useAuth();
  const access = operatorAccess(user?.id, platform.operators, !platform.errors.operators);
  const fetching = useIsFetching({ queryKey: ['v2', 'platform', 'requests'] });
  const [selected, setSelected] = useState<{ request: OperatorRequest; approve: boolean } | null>(null);
  const [approve, setApprove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const lastAction = useRef(0);
  const pending = platform.requests.filter((request) => request.status === 'pending');

  const close = () => {
    if (!busy) {
      setSelected(null);
      setError(null);
    }
  };

  const review = async () => {
    const now = Date.now();
    if (!selected || !access.canManageAccess || busy || now - lastAction.current < 500) return;
    lastAction.current = now;
    setBusy(true);
    setError(null);
    try {
      await platform.reviewRequest({ requestId: selected.request.id, approve: selected.approve });
      setNotice(selected.approve ? 'Operator access approved.' : 'Operator request rejected.');
      setSelected(null);
    } catch (cause) {
      setError(friendlyError((cause as Error).message));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="operator-approvals-title">
      <h2 id="operator-approvals-title" className="text-lg font-extrabold">Operator approvals</h2>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">Review requests for platform-level access. Approval never grants access to group finance.</p>
      {notice && <div role="status" className="mt-4 rounded-2xl border border-success/30 bg-success/5 p-4 text-sm font-semibold">{notice}</div>}
      <div className="mt-5">
        {platform.errors.requests ? (
          <ErrorBox message={platform.errors.requests.message} onRetry={() => void platform.refresh()} />
        ) : fetching > 0 && platform.requests.length === 0 ? (
          <div className="space-y-3" aria-busy="true"><Skeleton className="h-40 rounded-2xl" /><Skeleton className="h-40 rounded-2xl" /></div>
        ) : pending.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-8 text-center">
            <Check className="mx-auto h-7 w-7 text-success" />
            <p className="mt-3 font-semibold">No pending requests</p>
            <p className="mt-1 text-sm text-muted-foreground">New operator-access requests will appear here.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {pending.map((request) => (
              <li key={request.id} className="rounded-2xl bg-card p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-muted-foreground">Requesting user ID</p>
                    <p className="mt-1 break-all font-mono text-xs font-semibold">{request.user_id}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-bold">Pending</span>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">Requested {formatPlatformDate(request.requested_at)}</p>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <Button variant="outline" className="h-11 rounded-xl" disabled={busy || !access.canManageAccess} onClick={() => { setSelected({ request, approve: false }); setApprove(false); setError(null); setNotice(null); }}><X className="mr-1.5 h-4 w-4" />Reject</Button>
                  <Button className="h-11 rounded-xl" disabled={busy || !access.canManageAccess} onClick={() => { setSelected({ request, approve: true }); setApprove(true); setError(null); setNotice(null); }}><Check className="mr-1.5 h-4 w-4" />Approve</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) close(); }}>
        <DialogContent className="w-[calc(100%-2rem)] rounded-2xl">
          <DialogHeader>
            <DialogTitle>{approve ? 'Approve operator access?' : 'Reject this request?'}</DialogTitle>
            <DialogDescription>{approve ? 'This user will manage platform operators and see aggregate counts only. They will not gain access to member identities or group finance.' : 'No operator access will be granted. The request will be marked as rejected.'}</DialogDescription>
          </DialogHeader>
          {selected && <div className="rounded-xl bg-muted p-4"><p className="text-xs text-muted-foreground">User ID</p><p className="mt-1 break-all font-mono text-xs font-semibold">{selected.request.user_id}</p></div>}
          {error && <ErrorBox message={error} />}
          <DialogFooter className="gap-2 sm:space-x-0">
            <Button variant="outline" className="h-11 rounded-xl" disabled={busy} onClick={close}>Cancel</Button>
            <Button variant={approve ? 'default' : 'destructive'} className="h-11 rounded-xl" disabled={busy || !selected} onClick={() => void review()}>
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserCheck className="mr-2 h-4 w-4" />}
              {approve ? 'Confirm approval' : 'Confirm rejection'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
