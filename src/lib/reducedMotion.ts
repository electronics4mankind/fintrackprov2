// Reduced-motion preference: system | on | off
// When effectively "on", we disable rainbow running lights and any animated
// border effects by toggling data-runlights="off" + data-reduced-motion="on".

import { applyRunlights, getRunlights } from './runlights';

const STORAGE_KEY = 'app:reduced-motion';
export type ReducedMotionMode = 'system' | 'on' | 'off';

const listeners = new Set<(m: ReducedMotionMode) => void>();

export function getReducedMotion(): ReducedMotionMode {
  try {
    const v = localStorage.getItem(STORAGE_KEY) as ReducedMotionMode | null;
    return v === 'on' || v === 'off' ? v : 'system';
  } catch {
    return 'system';
  }
}

export function systemPrefersReduced(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isReducedMotionActive(mode: ReducedMotionMode = getReducedMotion()): boolean {
  if (mode === 'on') return true;
  if (mode === 'off') return false;
  return systemPrefersReduced();
}

export function applyReducedMotion(mode: ReducedMotionMode = getReducedMotion()) {
  if (typeof document === 'undefined') return;
  const active = isReducedMotionActive(mode);
  document.documentElement.setAttribute('data-reduced-motion', active ? 'on' : 'off');
  // Force runlights off when reduced motion is active; otherwise honor user pref.
  if (active) {
    document.documentElement.setAttribute('data-runlights', 'off');
  } else {
    applyRunlights(getRunlights());
  }
}

export function setReducedMotion(mode: ReducedMotionMode) {
  try { localStorage.setItem(STORAGE_KEY, mode); } catch { /* ignore */ }
  applyReducedMotion(mode);
  listeners.forEach((fn) => fn(mode));
}

export function subscribeReducedMotion(fn: (m: ReducedMotionMode) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Wire up the OS-level media query so "system" mode reacts to changes. */
export function watchSystemReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const handler = () => {
    if (getReducedMotion() === 'system') applyReducedMotion('system');
  };
  mq.addEventListener?.('change', handler);
  return () => mq.removeEventListener?.('change', handler);
}
