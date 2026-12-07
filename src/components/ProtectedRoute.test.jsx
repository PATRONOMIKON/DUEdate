import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';

vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }));
import { useAuth } from '../context/AuthContext';

describe('ProtectedRoute', () => {
  test('shows a loading state while checking the session', () => {
    useAuth.mockReturnValue({ user: null, loading: true });
    render(<MemoryRouter><Routes><Route element={<ProtectedRoute />}><Route path="/private" element={<p>Private page</p>} /></Route></Routes></MemoryRouter>);
    expect(screen.getByText(/checking your session/i)).toBeInTheDocument();
  });

  test('redirects signed-out visitors to login', () => {
    useAuth.mockReturnValue({ user: null, loading: false });
    render(<MemoryRouter initialEntries={['/private']}><Routes><Route path="/login" element={<p>Login page</p>} /><Route element={<ProtectedRoute />}><Route path="/private" element={<p>Private page</p>} /></Route></Routes></MemoryRouter>);
    expect(screen.getByText('Login page')).toBeInTheDocument();
    expect(screen.queryByText('Private page')).not.toBeInTheDocument();
  });

  test('renders protected content for an authenticated user', () => {
    useAuth.mockReturnValue({ user: { id: 'user-1' }, loading: false });
    render(<MemoryRouter initialEntries={['/private']}><Routes><Route element={<ProtectedRoute />}><Route path="/private" element={<p>Private page</p>} /></Route></Routes></MemoryRouter>);
    expect(screen.getByText('Private page')).toBeInTheDocument();
  });
});
