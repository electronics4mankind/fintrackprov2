import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LogoutConfirmDialog } from '@/components/auth/LogoutConfirmDialog';

const logoutMock = vi.fn();
vi.mock('@/contexts/AppContext', () => ({
  useApp: () => ({ logout: logoutMock }),
}));
const navigateMock = vi.fn();
vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
}));

describe('LogoutConfirmDialog – cancel flow', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('sb-access-token', 'fake-jwt');
    localStorage.setItem('app:user', JSON.stringify({ id: 'u1', name: 'Demo' }));
    logoutMock.mockReset();
    navigateMock.mockReset();
  });

  it('does not purge cached data or log the user out when Cancel is clicked', () => {
    const onOpenChange = vi.fn();
    render(<LogoutConfirmDialog open onOpenChange={onOpenChange} />);

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));

    expect(logoutMock).not.toHaveBeenCalled();
    expect(navigateMock).not.toHaveBeenCalled();
    expect(localStorage.getItem('sb-access-token')).toBe('fake-jwt');
    expect(localStorage.getItem('app:user')).not.toBeNull();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
