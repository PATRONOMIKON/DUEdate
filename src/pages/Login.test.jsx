import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import Login from './Login';

const { login } = vi.hoisted(() => ({ login: vi.fn() }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: null, loading: false, login }) }));

describe('Login page', () => {
  beforeEach(() => login.mockReset());

  test('submits the email and password', async () => {
    login.mockResolvedValue({ id: 'u1' });
    render(<MemoryRouter><Login /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'student@example.com' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'Password12345' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => expect(login).toHaveBeenCalledWith({ email: 'student@example.com', password: 'Password12345' }));
  });

  test('shows a helpful message when authentication fails', async () => {
    login.mockRejectedValue(new Error('Email or password is incorrect.'));
    render(<MemoryRouter><Login /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'student@example.com' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'incorrect' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.');
  });
});
