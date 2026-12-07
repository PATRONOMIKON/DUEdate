import { createSession, databaseRequest, handleError, hashPassword, json, setSecurityHeaders, setSessionCookie, verifyCsrf } from '../../lib/auth.js';

export default async function handler(req, res) {
  setSecurityHeaders(res);
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  if (!verifyCsrf(req)) return json(res, 403, { error: 'Security check failed. Refresh the page and try again.' });
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json(res, 400, { error: 'Enter a valid email address.' });
  if (password.length < 10 || password.length > 128 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return json(res, 400, { error: 'Password must be 10–128 characters and include at least one letter and one number.' });
  }
  try {
    const { salt, hash } = hashPassword(password);
    const result = await databaseRequest('users?select=id,email', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ email, password_salt: salt, password_hash: hash }),
    });
    if (result.conflict || !result.data?.[0]) return json(res, 409, { error: 'An account with this email already exists.' });
    const user = result.data[0];
    setSessionCookie(res, createSession(user));
    return json(res, 201, { user: { id: user.id, email: user.email }, expiresAt: Date.now() + 8 * 60 * 60 * 1000 });
  } catch (error) {
    return handleError(res, error);
  }
}
