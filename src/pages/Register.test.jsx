import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import Register from './Register';

const { register } = vi.hoisted(() => ({ register: vi.fn() }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: null, loading: false, register }) }));

describe('Register page', () => {
  test('rejects mismatched passwords before sending a request', async () => {
    register.mockClear();
    render(<MemoryRouter><Register /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'new@example.com' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'Password1234' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'Different1234' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Passwords do not match.');
    expect(register).not.toHaveBeenCalled();
  });

  test('submits valid matching credentials', async () => {
    register.mockResolvedValue({ id: 'new-user' });
    render(<MemoryRouter><Register /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'new@example.com' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'Password1234' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'Password1234' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    expect(register).toHaveBeenCalledWith({ email: 'new@example.com', password: 'Password1234' });
  });
});
