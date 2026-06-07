// Small in-memory log of cache/auth purges, plus a tiny pub/sub
// so a dev status panel can react in real-time.

export type PurgeReason = 'cold-start' | 'session-expired' | 'logout' | 'manual';

export interface PurgeEvent {
  id: string;
  ts: number;
  reason: PurgeReason;
  detail?: string;
  removedKeys?: string[];
}

const MAX_ENTRIES = 50;
const entries: PurgeEvent[] = [];
const listeners = new Set<(e: PurgeEvent[]) => void>();

export function recordPurge(reason: PurgeReason, detail?: string, removedKeys?: string[]) {
  const evt: PurgeEvent = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ts: Date.now(),
    reason,
    detail,
    removedKeys,
  };
  entries.unshift(evt);
  if (entries.length > MAX_ENTRIES) entries.length = MAX_ENTRIES;
  listeners.forEach((fn) => fn([...entries]));
  if (typeof console !== 'undefined') {
    // eslint-disable-next-line no-console
    console.info(`[purge:${reason}]`, detail ?? '', removedKeys ?? []);
  }
}

export function getPurgeLog(): PurgeEvent[] {
  return [...entries];
}

export function subscribePurgeLog(fn: (e: PurgeEvent[]) => void): () => void {
  listeners.add(fn);
  fn([...entries]);
  return () => listeners.delete(fn);
}

export function clearPurgeLog() {
  entries.length = 0;
  listeners.forEach((fn) => fn([]));
}
