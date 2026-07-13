import { describe, it, expect, beforeEach } from 'vitest';
import {
  getAllCustomCategories,
  setCustomCategories,
} from '@/lib/categoryResolver';

describe('categoryResolver referential stability', () => {
  beforeEach(() => setCustomCategories([]));

  it('returns the same reference across repeated calls (empty)', () => {
    const first = getAllCustomCategories();
    for (let i = 0; i < 50; i++) {
      expect(getAllCustomCategories()).toBe(first);
    }
  });

  it('returns the same reference across repeated calls (populated)', () => {
    setCustomCategories([
      { id: '1', type: 'income', label: 'Bonus' },
      { id: '2', type: 'expense', label: 'Pets' },
    ]);
    const snap = getAllCustomCategories();
    for (let i = 0; i < 50; i++) {
      expect(getAllCustomCategories()).toBe(snap);
    }
  });

  it('produces a new reference only when setCustomCategories is called with new data', () => {
    const a = getAllCustomCategories();
    setCustomCategories([{ id: 'x', type: 'income', label: 'X' }]);
    const b = getAllCustomCategories();
    expect(b).not.toBe(a);
    const b2 = getAllCustomCategories();
    expect(b2).toBe(b);
  });
});
