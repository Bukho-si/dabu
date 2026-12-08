import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ErrorBox } from '@/v2/components/Shell';
import { useOperator } from '@/v2/lib/operator/useOperator';
import type { OperatorRole } from '@/v2/lib/operator/types';
import type { PlatformOperator } from '@/v2/lib/platform/types';
import { canSetRole, type operatorAccess } from './operator-access';

export function OperatorRoleControl({ operator, access }: { operator: PlatformOperator; access: ReturnType<typeof operatorAccess> }) {
  const data = useOperator();
  const client = useQueryClient();
  const [role, setRole] = useState<OperatorRole>(operator.operator_role);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);
  const lastSubmit = useRef(0);
  const save = async () => {
    if (!canSetRole(access, operator, role) || lock.current || Date.now() - lastSubmit.current < 500) return;
    lock.current = true; lastSubmit.current = Date.now(); setBusy(true); setError(null);
    try {
      await data.setOperatorRole({ userId: operator.user_id, role });
      await client.invalidateQueries({ queryKey: ['v2', 'platform'] }); setOpen(false);
    } catch (cause) { setError((cause as Error).message); }
    finally { lock.current = false; setBusy(false); }
  };
  return <div className="mt-3"><p className="text-sm font-semibold capitalize">{operator.operator_role}</p>{(access.canManageAccess || access.canBootstrap) && <Button variant="outline" className="mt-3 min-h-11 w-full" onClick={() => { setRole(access.canBootstrap ? 'owner' : operator.operator_role); setError(null); setOpen(true); }}><ShieldCheck className="mr-2 h-4 w-4" />{access.canBootstrap ? 'Appoint first owner' : 'Change role'}</Button>}
    <Dialog open={open} onOpenChange={value => { if (!lock.current) setOpen(value); }}><DialogContent><DialogHeader><DialogTitle>{access.canBootstrap ? 'Appoint first owner' : 'Change operator role'}</DialogTitle><DialogDescription>{operator.display_name}</DialogDescription></DialogHeader><Select value={role} disabled={busy} onValueChange={value => { if (value === 'owner' || value === 'operator' || value === 'support') setRole(value); }}><SelectTrigger aria-label="Operator role"><SelectValue /></SelectTrigger><SelectContent>{(['owner', 'operator', 'support'] as const).map(value => <SelectItem key={value} value={value} disabled={!canSetRole(access, operator, value)}>{value}</SelectItem>)}</SelectContent></Select>{error && <ErrorBox message={error} />}<DialogFooter className="gap-2"><Button variant="outline" disabled={busy} onClick={() => setOpen(false)}>Cancel</Button><Button disabled={busy || !canSetRole(access, operator, role) || role === operator.operator_role} onClick={() => void save()}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save role</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}