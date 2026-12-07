import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthContext';

vi.mock('../services/authApi', () => ({
  getCurrentUser: vi.fn(),
  loginAccount: vi.fn(),
  registerAccount: vi.fn(),
  logoutAccount: vi.fn(),
}));
import { getCurrentUser, loginAccount, logoutAccount, registerAccount } from '../services/authApi';

function AuthControls() {
  const auth = useAuth();
  return <div>
    <span>{auth.loading ? 'loading' : auth.user?.email || 'signed out'}</span>
    <button onClick={() => auth.login({ email: 'a@example.com', password: 'Password1234' })}>login</button>
    <button onClick={() => auth.register({ email: 'b@example.com', password: 'Password1234' })}>register</button>
    <button onClick={() => auth.logout()}>logout</button>
  </div>;
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCurrentUser.mockResolvedValue({ user: null, expiresAt: null });
  });

  test('loads the existing session on startup', async () => {
    getCurrentUser.mockResolvedValue({ user: { id: '1', email: 'student@example.com' }, expiresAt: Date.now() + 60_000 });
    render(<AuthProvider><AuthControls /></AuthProvider>);
    expect(await screen.findByText('student@example.com')).toBeInTheDocument();
  });

  test('updates authentication state after login and logout', async () => {
    loginAccount.mockResolvedValue({ user: { id: '1', email: 'a@example.com' } });
    logoutAccount.mockResolvedValue({ success: true });
    render(<AuthProvider><AuthControls /></AuthProvider>);
    await screen.findByText('signed out');
    fireEvent.click(screen.getByText('login'));
    await screen.findByText('a@example.com');
    fireEvent.click(screen.getByText('logout'));
    await waitFor(() => expect(screen.getByText('signed out')).toBeInTheDocument());
  });

  test('updates authentication state after registration', async () => {
    registerAccount.mockResolvedValue({ user: { id: '2', email: 'b@example.com' } });
    render(<AuthProvider><AuthControls /></AuthProvider>);
    await screen.findByText('signed out');
    fireEvent.click(screen.getByText('register'));
    expect(await screen.findByText('b@example.com')).toBeInTheDocument();
  });
});
