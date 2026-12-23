import type { NavigateFunction } from 'react-router-dom';

const MORE_FLAG = 'openMoreSheet';

/**
 * Navigate back to the "More" sheet (which lives on /dashboard).
 * Sets a session flag that BottomNav reads on mount to re-open the sheet.
 */
export function goBackToMore(navigate: NavigateFunction) {
  try {
    sessionStorage.setItem(MORE_FLAG, '1');
  } catch {}
  navigate('/dashboard');
}

/** Return to the dashboard without reopening the More sheet. */
export function goBackToDashboard(navigate: NavigateFunction) {
  try {
    sessionStorage.removeItem(MORE_FLAG);
  } catch {}
  navigate('/dashboard', { replace: true });
}

export function consumeMoreFlag(): boolean {
  try {
    if (sessionStorage.getItem(MORE_FLAG) === '1') {
      sessionStorage.removeItem(MORE_FLAG);
      return true;
    }
  } catch {}
  return false;
}
