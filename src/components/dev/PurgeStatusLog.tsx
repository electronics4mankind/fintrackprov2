import { useEffect, useState } from 'react';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import { subscribePurgeLog, clearPurgeLog, type PurgeEvent } from '@/lib/purgeLog';
import {
  getPurgeLogVisible,
  setPurgeLogVisible,
  subscribePurgeLogVisible,
} from '@/lib/purgeLogVisibility';

const reasonColor: Record<string, string> = {
  'cold-start': 'text-sky-400',
  'session-expired': 'text-amber-400',
  logout: 'text-rose-400',
  manual: 'text-muted-foreground',
};

/**
 * Tiny floating dev panel that lists every cached-data purge so developers
 * can see when restart / session-expiry / logout flows actually wipe state.
 * Visibility is controlled by a persisted user toggle (no rebuild needed).
 */
export function PurgeStatusLog() {
  const [events, setEvents] = useState<PurgeEvent[]>([]);
  const [open, setOpen] = useState(true);
  const [visible, setVisibleState] = useState(getPurgeLogVisible());

  useEffect(() => subscribePurgeLog(setEvents), []);
  useEffect(() => subscribePurgeLogVisible(setVisibleState), []);

  if (!visible) return null;

  return (
    <div className="fixed bottom-2 right-2 z-[9999] max-w-[320px] text-xs font-mono">
      <div className="flex items-center justify-end gap-1 mb-1">
        <button
          aria-label={open ? 'Hide purge log' : 'Show purge log'}
          onClick={() => setOpen((v) => !v)}
          className="p-1 rounded bg-card/80 border border-border backdrop-blur"
        >
          {open ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
        </button>
        {open && (
          <>
            <button
              aria-label="Clear purge log"
              onClick={clearPurgeLog}
              className="p-1 rounded bg-card/80 border border-border backdrop-blur"
            >
              <Trash2 className="w-3 h-3" />
            </button>
            <button
              aria-label="Dismiss purge log panel"
              onClick={() => setPurgeLogVisible(false)}
              className="p-1 rounded bg-card/80 border border-border backdrop-blur"
              title="Hide panel (re-enable from Settings → Developer)"
            >
              ✕
            </button>
          </>
        )}
      </div>
      {open && (
        <div
          role="log"
          aria-label="Cache purge log"
          className="bg-card/80 backdrop-blur border border-border rounded-lg p-2 max-h-56 overflow-auto space-y-1 shadow-lg"
        >
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">
            Purge log ({events.length})
          </div>
          {events.length === 0 && (
            <div className="text-muted-foreground italic">No purges recorded yet.</div>
          )}
          {events.map((e) => (
            <div key={e.id} className="leading-tight">
              <span className="text-muted-foreground">
                {new Date(e.ts).toLocaleTimeString()}
              </span>{' '}
              <span className={reasonColor[e.reason] ?? ''}>{e.reason}</span>
              {e.detail && <span className="text-muted-foreground"> — {e.detail}</span>}
              {e.removedKeys && e.removedKeys.length > 0 && (
                <div className="text-muted-foreground/70 truncate">
                  -{e.removedKeys.length} key(s): {e.removedKeys.join(', ')}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
