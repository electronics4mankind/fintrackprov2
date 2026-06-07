// Helpers for clearing persisted auth + cached user/profile data so the app
// can boot into a clean Splash → Auth flow.

import { recordPurge, type PurgeReason } from './purgeLog';

const AUTH_KEY_PREFIXES = ['sb-', 'supabase.', 'app:user', 'app:profile'];
const AUTH_KEY_EXACT = ['user', 'profile'];

export function purgePersistedAuth(reason: PurgeReason = 'manual', detail?: string) {
  const removed: string[] = [];
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (
        AUTH_KEY_PREFIXES.some((p) => key.startsWith(p)) ||
        AUTH_KEY_EXACT.includes(key)
      ) {
        toRemove.push(key);
      }
    }
    toRemove.forEach((k) => {
      localStorage.removeItem(k);
      removed.push(k);
    });
  } catch {
    /* ignore */
  }
  try {
    sessionStorage.removeItem('app:tab-session');
  } catch {
    /* ignore */
  }
  recordPurge(reason, detail, removed);
  return removed;
}

// Centralized session-expired handler. Purges cached data and bounces the
// user back to the Splash → Auth flow.
export function handleSessionExpired(detail = 'Session invalid or expired') {
  purgePersistedAuth('session-expired', detail);
  if (typeof window !== 'undefined') {
    const safeRoutes = ['/', '/auth', '/forgot-password', '/reset-password'];
    if (!safeRoutes.includes(window.location.pathname)) {
      window.location.replace('/');
    }
  }
}
