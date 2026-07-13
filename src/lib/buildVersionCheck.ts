// Poll index.html for the current bundle hash and notify subscribers
// when a new deployment is detected. UI decides how to prompt the user
// (see BuildUpdateBanner) rather than silently reloading.
const STORAGE_KEY = 'app:build-version';
const POLL_MS = 60_000;

const extractBundleHash = (html: string): string | null => {
  const m = html.match(/\/assets\/index-([A-Za-z0-9_-]+)\.js/);
  return m ? m[1] : null;
};

let started = false;
let currentHash: string | null = null;
let pendingHash: string | null = null;
const listeners = new Set<(newHash: string) => void>();

export const subscribeBuildUpdate = (fn: (newHash: string) => void): (() => void) => {
  listeners.add(fn);
  if (pendingHash) fn(pendingHash);
  return () => { listeners.delete(fn); };
};

export const getPendingBuildHash = () => pendingHash;

export const startBuildVersionCheck = () => {
  if (started || import.meta.env.DEV) return;
  started = true;

  const check = async () => {
    try {
      const res = await fetch(`/index.html?_=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const html = await res.text();
      const hash = extractBundleHash(html);
      if (!hash) return;

      if (!currentHash) {
        currentHash = sessionStorage.getItem(STORAGE_KEY) || hash;
        sessionStorage.setItem(STORAGE_KEY, currentHash);
      }
      if (hash !== currentHash && hash !== pendingHash) {
        pendingHash = hash;
        // eslint-disable-next-line no-console
        console.info('[buildVersionCheck] New build available', { currentHash, hash });
        listeners.forEach((l) => l(hash));
      }
    } catch {
      /* ignore */
    }
  };

  check();
  setInterval(check, POLL_MS);
  window.addEventListener('focus', check);
};

// Called by the banner "Reload now" button. Marks new hash as current
// so we don't re-prompt after the reload finishes.
export const acceptBuildUpdate = () => {
  if (pendingHash) sessionStorage.setItem(STORAGE_KEY, pendingHash);
};
