// Global on/off control for the rainbow running-light borders.
// Toggle is persisted in localStorage and applied as a data attribute on
// <html>, which CSS rules in index.css use to suppress the animation.

const STORAGE_KEY = 'app:runlights';
const ATTR = 'data-runlights';

type State = 'on' | 'off';

const listeners = new Set<(s: State) => void>();

export function getRunlights(): State {
  try {
    return (localStorage.getItem(STORAGE_KEY) as State) === 'off' ? 'off' : 'on';
  } catch {
    return 'on';
  }
}

export function applyRunlights(state: State = getRunlights()) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute(ATTR, state);
}

export function setRunlights(state: State) {
  try { localStorage.setItem(STORAGE_KEY, state); } catch { /* ignore */ }
  applyRunlights(state);
  listeners.forEach((fn) => fn(state));
}

export function subscribeRunlights(fn: (s: State) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
