import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NavigateFunction } from 'react-router-dom';
import { goBackToDashboard } from '@/lib/navigation';

describe('Settings back navigation', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('returns to Home without reopening the More sheet', () => {
    sessionStorage.setItem('openMoreSheet', '1');
    const navigate = vi.fn() as unknown as NavigateFunction;

    goBackToDashboard(navigate);

    expect(sessionStorage.getItem('openMoreSheet')).toBeNull();
    expect(navigate).toHaveBeenCalledWith('/dashboard', { replace: true });
  });
});