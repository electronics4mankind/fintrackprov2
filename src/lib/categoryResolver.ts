// Global custom-category resolver — populated by AppContext, read by
// every display site (cards, reports, exporters) so custom categories
// render correctly without prop-drilling.
import { CATEGORY_INFO, Category } from '@/types';

export interface CustomCategory {
  id: string;
  type: 'income' | 'expense';
  label: string;
  icon?: string | null;
}

let CUSTOM_MAP: Record<string, CustomCategory> = {};
let CUSTOM_LIST: CustomCategory[] = [];
const listeners = new Set<() => void>();

const debugOn = (): boolean => {
  try { return localStorage.getItem('debug_categories') === '1'; } catch { return false; }
};

export const setCustomCategories = (list: CustomCategory[]) => {
  CUSTOM_MAP = Object.fromEntries(list.map((c) => [`c_${c.id}`, c]));
  CUSTOM_LIST = list;
  if (debugOn()) {
    // eslint-disable-next-line no-console
    console.log('[categoryResolver] setCustomCategories → new snapshot', {
      length: list.length,
      ref: CUSTOM_LIST,
    });
  }
  listeners.forEach((l) => l());
};

export const subscribeCustomCategories = (fn: () => void): (() => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};

// Return a stable reference; only changes when setCustomCategories is called.
// Required for useSyncExternalStore to avoid infinite render loops.
let getCallCount = 0;
export const getAllCustomCategories = (): CustomCategory[] => {
  if (debugOn()) {
    getCallCount += 1;
    // eslint-disable-next-line no-console
    console.log('[categoryResolver] getAllCustomCategories()', {
      call: getCallCount,
      length: CUSTOM_LIST.length,
      ref: CUSTOM_LIST,
    });
  }
  return CUSTOM_LIST;
};

export interface ResolvedCategoryInfo {
  label: string;
  icon: string;
  color: string;
  isCustom: boolean;
}

const FALLBACK: ResolvedCategoryInfo = {
  label: 'Other',
  icon: 'MoreHorizontal',
  color: 'text-gray-400',
  isCustom: false,
};

export const getCategoryInfo = (cat: string | Category): ResolvedCategoryInfo => {
  if (typeof cat === 'string' && cat.startsWith('c_') && CUSTOM_MAP[cat]) {
    const c = CUSTOM_MAP[cat];
    return {
      label: c.label,
      icon: c.icon || 'Tag',
      color: c.type === 'income' ? 'text-emerald-400' : 'text-orange-400',
      isCustom: true,
    };
  }
  const info = CATEGORY_INFO[cat as Category];
  return info ? { ...info, isCustom: false } : FALLBACK;
};

export const getCategoryLabel = (cat: string | Category): string =>
  getCategoryInfo(cat).label;
