import { afterEach, describe, expect, test, vi } from 'vitest';
import { createSession, getSessionUser, hashPassword, parseCookies, verifyCsrf, verifyPassword } from './auth.js';

describe('authentication security helpers', () => {
  afterEach(() => vi.useRealTimers());
  test('hashes passwords with a unique salt and verifies them', () => {
    const first = hashPassword('SafePassword123');
    const second = hashPassword('SafePassword123');
    expect(first.salt).not.toBe(second.salt);
    expect(verifyPassword('SafePassword123', first.salt, first.hash)).toBe(true);
    expect(verifyPassword('wrong-password', first.salt, first.hash)).toBe(false);
  });

  test('signs and verifies a session without exposing a token to the caller', () => {
    process.env.JWT_SECRET = 'test-secret-with-at-least-32-characters';
    const token = createSession({ id: 'user-123', email: 'student@example.com' });
    const req = { headers: { cookie: `duedate_session=${token}` } };
    expect(getSessionUser(req)).toEqual({ id: 'user-123', email: 'student@example.com' });
    expect(getSessionUser({ headers: { cookie: 'duedate_session=invalid' } })).toBeNull();
  });


  test('rejects an expired session token', () => {
    process.env.JWT_SECRET = 'test-secret-with-at-least-32-characters';
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
    const token = createSession({ id: 'user-expired', email: 'expired@example.com' });
    vi.setSystemTime(new Date('2026-12-01T20:00:01Z'));
    expect(getSessionUser({ headers: { cookie: `duedate_session=${token}` } })).toBeNull();
  });

  test('parses cookie values and rejects missing or mismatched CSRF tokens', () => {
    process.env.APP_ORIGIN = 'https://duedate.example';
    const req = { headers: { cookie: 'duedate_csrf=abc123', 'x-csrf-token': 'abc123', origin: 'https://duedate.example', host: 'duedate.example' } };
    expect(parseCookies(req).duedate_csrf).toBe('abc123');
    expect(verifyCsrf(req)).toBe(true);
    expect(verifyCsrf({ headers: { ...req.headers, 'x-csrf-token': 'different' } })).toBe(false);
    expect(verifyCsrf({ headers: { ...req.headers, origin: 'https://attacker.example' } })).toBe(false);
    expect(verifyCsrf({ headers: { ...req.headers, host: 'attacker.example' } })).toBe(false);
    expect(verifyCsrf({ headers: { ...req.headers, origin: undefined } })).toBe(false);
  });
});
