import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { purgePersistedAuth } from "./lib/authStorage";
import { applyRunlights } from "./lib/runlights";
import { applyReducedMotion, watchSystemReducedMotion } from "./lib/reducedMotion";
import { recordPurge } from "./lib/purgeLog";

// Apply rainbow running-light preference as early as possible so it takes
// effect before the first paint. Reduced motion may then override it.
applyRunlights();
applyReducedMotion();
watchSystemReducedMotion();

// Always start the app with a clean, blank state on cold start.
// If this browser tab has no in-memory session marker, purge any persisted
// Supabase auth tokens + cached user data so the splash/auth screen is shown
// instead of restoring a previous user profile.
(function ensureBlankColdStart() {
  try {
    const COLD_START_KEY = "app:tab-session";
    const alreadyWarm = sessionStorage.getItem(COLD_START_KEY);
    if (!alreadyWarm) {
      purgePersistedAuth("cold-start", "fresh tab / app restart");
      sessionStorage.setItem(COLD_START_KEY, "1");
    } else {
      recordPurge("cold-start", "warm tab — skipped purge", []);
    }
  } catch {
    // ignore storage access errors (private mode, etc.)
  }
})();

const root = createRoot(document.getElementById("root")!);
root.render(<App />);

// Mount the dev-only purge status panel so developers can verify cache
// wipes for restart / session-expiry / logout flows in real time.
if (import.meta.env.DEV) {
  import("./components/dev/PurgeStatusLog").then(({ PurgeStatusLog }) => {
    const host = document.createElement("div");
    host.id = "purge-log-host";
    document.body.appendChild(host);
    createRoot(host).render(<PurgeStatusLog />);
  });
}
