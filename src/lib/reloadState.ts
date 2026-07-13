// Shared "about to reload" pub/sub. Any component holding unsaved
// draft state (e.g., TransactionModal) listens and persists to
// sessionStorage before the page reloads. On mount it reads back.
//
// The current route (pathname + search + hash) is preserved
// automatically because we use window.location.reload() rather than
// navigating away.
export const BEFORE_RELOAD_EVENT = 'app:before-reload';
export const LAST_ROUTE_KEY = 'app:last-route';

export const emitBeforeReload = () => {
  try {
    sessionStorage.setItem(
      LAST_ROUTE_KEY,
      window.location.pathname + window.location.search + window.location.hash,
    );
  } catch {}
  window.dispatchEvent(new CustomEvent(BEFORE_RELOAD_EVENT));
};

export const onBeforeReload = (fn: () => void): (() => void) => {
  const handler = () => fn();
  window.addEventListener(BEFORE_RELOAD_EVENT, handler);
  // Also flush on real page unloads
  window.addEventListener('pagehide', handler);
  return () => {
    window.removeEventListener(BEFORE_RELOAD_EVENT, handler);
    window.removeEventListener('pagehide', handler);
  };
};
