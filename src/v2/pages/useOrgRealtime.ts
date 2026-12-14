import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const TABLES = ['org_payments', 'cycles', 'obligations'] as const;

/**
 * Live updates for one group. RLS still decides which rows arrive; the
 * organization_id filter only narrows the stream. Any change refreshes the
 * screens that read these tables.
 */
export function useOrgRealtime(organizationId: string | undefined) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!organizationId || import.meta.env.VITE_V2_MOCK === '1') return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        for (const area of ['pool', 'register', 'reports', 'shell'] as const) {
          void queryClient.invalidateQueries({ queryKey: ['v2', area] });
        }
      }, 300);
    };
    const channel = supabase.channel(`org-live-${organizationId}`);
    for (const table of TABLES) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table, filter: `organization_id=eq.${organizationId}` }, refresh);
    }
    channel.subscribe();
    return () => { clearTimeout(timer); void supabase.removeChannel(channel); };
  }, [organizationId, queryClient]);
}
