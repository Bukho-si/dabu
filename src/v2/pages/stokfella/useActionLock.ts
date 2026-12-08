import { useRef, useState } from 'react';

/** Prevent double-taps and duplicate financial submissions. */
export function useActionLock() {
  const [busy, setBusy] = useState(false);
  const lastRun = useRef(0);

  const run = async (action: () => Promise<void>) => {
    const now = Date.now();
    if (busy || now - lastRun.current < 500) return;
    lastRun.current = now;
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  return { busy, run };
}
