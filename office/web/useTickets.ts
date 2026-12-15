import { useEffect, useState } from 'react';
import type { Ticket } from '../tickets.ts';

export function useTickets() {
  const [s, set] = useState<{ tickets: Ticket[]; updatedAt: number | null; error?: string }>({ tickets: [], updatedAt: null });
  useEffect(() => {
    let busy = false, dead = false;
    const poll = async () => {
      if (busy) return;
      busy = true;
      try {
        const r = await fetch('/data'), body = await r.json();
        if (!r.ok) throw new Error(body.error ?? String(r.status));
        if (!dead) set({ tickets: body.tickets, updatedAt: Date.now() });
      } catch (e) { if (!dead) set((p) => ({ ...p, error: (e as Error).message })); }
      finally { busy = false; }
    };
    poll();
    const id = setInterval(poll, 5000);
    return () => { dead = true; clearInterval(id); };
  }, []);
  return s;
}
