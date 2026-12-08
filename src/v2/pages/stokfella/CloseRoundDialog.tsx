import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { friendlyError } from '@/v2/components/countries';
import type { Round } from '@/v2/lib/stokfella/types';
import { useState } from 'react';
import { useActionLock } from './useActionLock';

export function CloseRoundDialog({ round, onClose, onCloseRound, onDone }: { round: Round | null; onClose: () => void; onCloseRound: (roundId: string) => Promise<void>; onDone: (name: string) => void }) {
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useActionLock();

  const confirm = () => {
    if (!round) return;
    void run(async () => {
      setError(null);
      try {
        await onCloseRound(round.id);
        onDone(round.name);
      } catch (cause) {
        setError(friendlyError((cause as Error).message));
      }
    });
  };

  return (
    <Dialog open={Boolean(round)} onOpenChange={(next) => { if (!next && !busy) { setError(null); onClose(); } }}>
      <DialogContent className="w-[calc(100%-2rem)] rounded-2xl">
        <DialogHeader><DialogTitle>Close {round?.name}?</DialogTitle><DialogDescription>Closing stops further activity on this round. Existing savings and payout records stay unchanged.</DialogDescription></DialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter className="gap-2 sm:space-x-0"><Button variant="outline" className="h-11 rounded-xl" disabled={busy} onClick={onClose}>Keep open</Button><Button className="h-11 rounded-xl" disabled={busy} onClick={confirm}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Close round</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
