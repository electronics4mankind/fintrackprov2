import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";

import App from "./App.tsx";
import "./index.css";
import { purgePersistedAuth } from "./lib/authStorage";
import { applyRunlights } from "./lib/runlights";
import { applyReducedMotion, watchSystemReducedMotion } from "./lib/reducedMotion";
import { startBuildVersionCheck } from "./lib/buildVersionCheck";
import { ErrorBoundary } from "./components/ErrorBoundary";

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
      purgePersistedAuth("cold-start");
      sessionStorage.setItem(COLD_START_KEY, "1");
    }
  } catch {
    // ignore storage access errors (private mode, etc.)
  }
})();

startBuildVersionCheck();

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </HelmetProvider>
);

