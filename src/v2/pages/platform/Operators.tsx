import { useRef, useState, type FormEvent } from 'react';
import { Loader2, ShieldCheck, UserMinus, UserPlus, Users } from 'lucide-react';
import { useIsFetching } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBox } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import { useAuth } from '@/hooks/useAuth';
import type { PlatformOperator } from '@/v2/lib/platform/types';
import { canRevokeOperator, formatPlatformDate, isUuid } from './platform-utils';
import { usePlatformPage } from './PlatformLayout';
import { operatorAccess } from './operator-access';
import { OperatorRoleControl } from './OperatorRoleControl';

type OperatorAction = { type: 'grant'; userId: string } | { type: 'revoke'; operator: PlatformOperator };

export default function Operators() {
  const platform = usePlatformPage();
  const { user } = useAuth();
  const access = operatorAccess(user?.id, platform.operators, !platform.errors.operators);
  const fetching = useIsFetching({ queryKey: ['v2', 'platform', 'operators'] });
  const [userId, setUserId] = useState('');
  const [action, setAction] = useState<OperatorAction | null>(null);
  const [actionType, setActionType] = useState<OperatorAction['type']>('grant');
  const [actionUserId, setActionUserId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const lastAction = useRef(0);

  const prepareGrant = (event: FormEvent) => {
    event.preventDefault();
    const normalized = userId.trim();
    setNotice(null);
    if (!isUuid(normalized)) {
      setError('Enter a valid user ID in UUID format.');
      return;
    }
    setError(null);
    setActionType('grant');
    setActionUserId(normalized);
    setAction({ type: 'grant', userId: normalized });
  };

  const close = () => {
    if (!busy) {
      setAction(null);
      setError(null);
    }
  };

  const runAction = async () => {
    const now = Date.now();
    if (!action || !access.canManageAccess || busy || now - lastAction.current < 500) return;
    if (action.type === 'revoke' && !canRevokeOperator(user?.id, action.operator.user_id)) {
      setError('You cannot revoke your own operator access.');
      return;
    }
    lastAction.current = now;
    setBusy(true);
    setError(null);
    try {
      if (action.type === 'grant') {
        await platform.grantOperator(action.userId);
        setUserId('');
        setNotice('Operator access granted.');
      } else {
        await platform.revokeOperator(action.operator.user_id);
        setNotice('Operator access revoked.');
      }
      setAction(null);
    } catch (cause) {
      setError(friendlyError((cause as Error).message));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="platform-operators-title">
      <h2 id="platform-operators-title" className="text-lg font-extrabold">Platform operators</h2>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">{access.canBootstrap ? 'Appoint the first platform owner.' : access.role === 'support' ? 'Support · Read-only access' : 'Platform access and saved operator roles.'}</p>
      {notice && <div role="status" className="mt-4 rounded-2xl border border-success/30 bg-success/5 p-4 text-sm font-semibold">{notice}</div>}

      {access.canManageAccess && <form onSubmit={prepareGrant} className="mt-5 rounded-2xl bg-card p-5 shadow-sm">
        <Label htmlFor="operator-user-id">Grant access to a user ID</Label>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">Use the full UUID supplied by the account owner.</p>
        <div className="mt-3 space-y-3">
          <Input id="operator-user-id" value={userId} onChange={(event) => setUserId(event.target.value)} autoComplete="off" spellCheck={false} placeholder="00000000-0000-0000-0000-000000000000" required className="h-12 rounded-xl font-mono text-xs" />
          <Button type="submit" className="h-11 w-full rounded-xl" disabled={busy || !userId.trim()}><UserPlus className="mr-2 h-4 w-4" />Review grant</Button>
        </div>
        {error && !action && <div className="mt-4"><ErrorBox message={error} /></div>}
      </form>}

      <div className="mt-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Current operators</h3>
        <div className="mt-3">
          {platform.errors.operators ? (
            <ErrorBox message={platform.errors.operators.message} onRetry={() => void platform.refresh()} />
          ) : fetching > 0 && platform.operators.length === 0 ? (
            <div className="space-y-3" aria-busy="true"><Skeleton className="h-32 rounded-2xl" /><Skeleton className="h-32 rounded-2xl" /></div>
          ) : platform.operators.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-8 text-center"><Users className="mx-auto h-7 w-7 text-muted-foreground" /><p className="mt-3 font-semibold">No operators found</p></div>
          ) : (
            <ul className="space-y-3">
              {platform.operators.map((operator) => {
                const isSelf = user?.id === operator.user_id;
                const canRevoke = access.canManageAccess && canRevokeOperator(user?.id, operator.user_id) && !(operator.operator_role === 'owner' && access.ownerCount === 1);
                return (
                  <li key={operator.user_id} className="rounded-2xl bg-card p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0"><p className="font-semibold">{operator.display_name}</p><p className="mt-1 break-all font-mono text-xs text-muted-foreground">{operator.user_id}</p><p className="mt-2 text-xs text-muted-foreground">Granted {formatPlatformDate(operator.granted_at)}</p></div>
                      {isSelf && <span className="shrink-0 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-bold">You</span>}
                    </div>
                    <OperatorRoleControl operator={operator} access={access} />
                    {access.canManageAccess && <Button variant="outline" className="mt-4 h-11 w-full rounded-xl" disabled={busy || !canRevoke} title={isSelf ? 'You cannot revoke your own operator access' : undefined} onClick={() => { setActionType('revoke'); setActionUserId(operator.user_id); setAction({ type: 'revoke', operator }); setError(null); setNotice(null); }}><UserMinus className="mr-2 h-4 w-4" />{isSelf ? 'Own access protected' : 'Revoke access'}</Button>}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <Dialog open={Boolean(action)} onOpenChange={(open) => { if (!open) close(); }}>
        <DialogContent className="w-[calc(100%-2rem)] rounded-2xl">
          <DialogHeader>
            <DialogTitle>{actionType === 'grant' ? 'Grant operator access?' : 'Revoke operator access?'}</DialogTitle>
            <DialogDescription>{actionType === 'grant' ? 'This user will manage platform operators and see aggregate platform counts. They will not gain access to group finance.' : 'This user will immediately lose platform operator access. Their group memberships are not changed.'}</DialogDescription>
          </DialogHeader>
          {actionUserId && <div className="rounded-xl bg-muted p-4"><p className="text-xs text-muted-foreground">User ID</p><p className="mt-1 break-all font-mono text-xs font-semibold">{actionUserId}</p></div>}
          {error && <ErrorBox message={error} />}
          <DialogFooter className="gap-2 sm:space-x-0">
            <Button variant="outline" className="h-11 rounded-xl" disabled={busy} onClick={close}>Cancel</Button>
            <Button variant={actionType === 'revoke' ? 'destructive' : 'default'} className="h-11 rounded-xl" disabled={busy || !action} onClick={() => void runAction()}>
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
              {actionType === 'grant' ? 'Confirm grant' : 'Confirm revocation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
