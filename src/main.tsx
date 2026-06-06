import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Always start the app with a clean, blank state on cold start.
// If this browser tab has no in-memory session marker, purge any persisted
// Supabase auth tokens + cached user data so the splash/auth screen is shown
// instead of restoring a previous user profile.
(function ensureBlankColdStart() {
  try {
    const COLD_START_KEY = "app:tab-session";
    const alreadyWarm = sessionStorage.getItem(COLD_START_KEY);
    if (!alreadyWarm) {
      // Remove every Supabase auth token (keys look like "sb-<ref>-auth-token")
      // and any of our own cached profile/user keys.
      const toRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key) continue;
        if (
          key.startsWith("sb-") ||
          key.startsWith("supabase.") ||
          key === "user" ||
          key === "profile" ||
          key.startsWith("app:user") ||
          key.startsWith("app:profile")
        ) {
          toRemove.push(key);
        }
      }
      toRemove.forEach((k) => localStorage.removeItem(k));
      sessionStorage.setItem(COLD_START_KEY, "1");
    }
  } catch {
    // ignore storage access errors (private mode, etc.)
  }
})();

createRoot(document.getElementById("root")!).render(<App />);
