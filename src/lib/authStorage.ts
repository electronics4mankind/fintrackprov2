// Helpers for clearing persisted auth + cached user/profile data so the app
// can boot into a clean Splash → Auth flow.

const AUTH_KEY_PREFIXES = ['sb-', 'supabase.', 'app:user', 'app:profile'];
const AUTH_KEY_EXACT = ['user', 'profile'];

export function purgePersistedAuth() {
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
    toRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
  try {
    sessionStorage.removeItem('app:tab-session');
  } catch {
    /* ignore */
  }
}
