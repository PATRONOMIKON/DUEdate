import { afterEach, describe, expect, test, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('auth API client', () => {
  test('fetches a CSRF token and sends it with registration', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ csrfToken: 'csrf-value' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ user: { id: 'u1', email: 'user@example.com' } }) });
    vi.stubGlobal('fetch', fetchMock);
    const { registerAccount } = await import('./authApi');
    await registerAccount({ email: 'user@example.com', password: 'Password1234' });
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/auth/register', expect.objectContaining({
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': 'csrf-value' },
    }));
  });

  test('returns server errors as readable exceptions', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'Account is unavailable.' }) }));
    const { refreshCsrfToken } = await import('./authApi');
    await expect(refreshCsrfToken()).rejects.toThrow('Account is unavailable.');
  });
});
