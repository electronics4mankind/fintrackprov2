// Poll index.html for the current bundle hash and reload when a new
// deployment is detected. Prevents users from running a stale index-*.js
// after we ship a fix.
const STORAGE_KEY = 'app:build-version';
const POLL_MS = 60_000;

const extractBundleHash = (html: string): string | null => {
  // Vite emits <script type="module" crossorigin src="/assets/index-XXXX.js">
  const m = html.match(/\/assets\/index-([A-Za-z0-9_-]+)\.js/);
  return m ? m[1] : null;
};

let started = false;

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

      const known = sessionStorage.getItem(STORAGE_KEY);
      if (!known) {
        sessionStorage.setItem(STORAGE_KEY, hash);
        return;
      }
      if (known !== hash) {
        // eslint-disable-next-line no-console
        console.info('[buildVersionCheck] New build detected — reloading', { known, hash });
        sessionStorage.setItem(STORAGE_KEY, hash);
        window.location.reload();
      }
    } catch {
      /* offline or fetch error — ignore */
    }
  };

  // Seed + poll + check on tab focus
  check();
  setInterval(check, POLL_MS);
  window.addEventListener('focus', check);
};
