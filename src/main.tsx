import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { purgePersistedAuth } from "./lib/authStorage";

// Always start the app with a clean, blank state on cold start.
// If this browser tab has no in-memory session marker, purge any persisted
// Supabase auth tokens + cached user data so the splash/auth screen is shown
// instead of restoring a previous user profile.
(function ensureBlankColdStart() {
  try {
    const COLD_START_KEY = "app:tab-session";
    const alreadyWarm = sessionStorage.getItem(COLD_START_KEY);
    if (!alreadyWarm) {
      purgePersistedAuth();
      sessionStorage.setItem(COLD_START_KEY, "1");

      // Dev-only sanity check: confirm no leftover auth/profile data is
      // visible after the purge, so the app reliably renders Splash → Auth.
      if (import.meta.env.DEV) {
        const leftovers: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (!key) continue;
          if (
            key.startsWith("sb-") ||
            key.startsWith("supabase.") ||
            key.startsWith("app:user") ||
            key.startsWith("app:profile") ||
            key === "user" ||
            key === "profile"
          ) {
            leftovers.push(key);
          }
        }
        if (leftovers.length > 0) {
          // eslint-disable-next-line no-console
          console.warn(
            "[blank-start-check] Leftover auth/profile keys after purge:",
            leftovers
          );
        } else {
          // eslint-disable-next-line no-console
          console.info(
            "[blank-start-check] OK — cold start is blank, Splash → Auth will render."
          );
        }
      }
    }
  } catch {
    // ignore storage access errors (private mode, etc.)
  }
})();

createRoot(document.getElementById("root")!).render(<App />);
