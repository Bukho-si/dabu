import type { PlatformOperator } from '@/v2/lib/platform/types';
import type { OperatorRole } from '@/v2/lib/operator/types';

/** Presentation gates only; RPCs remain the authority. */
export function operatorAccess(userId: string | undefined, operators: PlatformOperator[], ready: boolean) {
  const role = ready ? operators.find((operator) => operator.user_id === userId)?.operator_role : undefined;
  const ownerCount = operators.filter((operator) => operator.operator_role === 'owner').length;
  return { role, canManage: role === 'owner' || role === 'operator', canManageAccess: role === 'owner', canBootstrap: Boolean(role) && ownerCount === 0 && ready, ownerCount };
}

export function canSetRole(access: ReturnType<typeof operatorAccess>, target: PlatformOperator, role: OperatorRole) {
  if (!access.canManageAccess && !(access.canBootstrap && role === 'owner')) return false;
  return !(target.operator_role === 'owner' && access.ownerCount === 1 && role !== 'owner');
}