import { useCallback, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useOrg } from '@/v2/lib/org-context';
import { usePool } from '@/v2/lib/pool/usePool';
import { useOrgRealtime } from '../useOrgRealtime';

export function usePoolPage() {
  const { orgId } = useParams();
  const org = useOrg();
  const queryClient = useQueryClient();
  const membership = org.memberships.find((item) => item.organization_id === orgId) ?? null;
  const ready = Boolean(membership && org.activeOrg?.id === membership.organization_id);

  useEffect(() => {
    // Re-assert when another effect resets the active group (deep link while a different group is stored).
    if (membership && org.activeOrg?.id !== membership.organization_id) org.setActiveOrg(membership.organization_id);
  }, [membership, org.activeOrg?.id, org.setActiveOrg]);

  // The active organisation comes only from useOrg; the URL is a lookup key.
  const pool = usePool(ready ? org.activeOrg?.id : undefined);
  useOrgRealtime(ready ? org.activeOrg?.id : undefined);

  const retryPool = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['v2', 'pool'] });
  }, [queryClient]);

  return {
    ...org,
    membership,
    ready,
    isResolving: org.isLoading || Boolean(membership && !ready),
    pool,
    retryPool,
  };
}

export type PoolPageState = ReturnType<typeof usePoolPage>;
