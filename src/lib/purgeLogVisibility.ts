// Persisted visibility flag for the dev-only PurgeStatusLog panel.
// Defaults to visible. Toggling it does NOT require a code change/rebuild.

const KEY = 'app:purge-log-visible';
const listeners = new Set<(v: boolean) => void>();

export function getPurgeLogVisible(): boolean {
  try {
    const v = localStorage.getItem(KEY);
    return v === null ? true : v === '1';
  } catch {
    return true;
  }
}

export function setPurgeLogVisible(v: boolean) {
  try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* ignore */ }
  listeners.forEach((fn) => fn(v));
}

export function subscribePurgeLogVisible(fn: (v: boolean) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
