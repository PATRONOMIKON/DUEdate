import { createSession, databaseRequest, handleError, json, setSecurityHeaders, setSessionCookie, verifyCsrf, verifyPassword } from '../../lib/auth.js';

export default async function handler(req, res) {
  setSecurityHeaders(res);
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  if (!verifyCsrf(req)) return json(res, 403, { error: 'Security check failed. Refresh the page and try again.' });
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email || !password || email.length > 254 || password.length > 128) return json(res, 400, { error: 'Enter your email and password.' });
  try {
    const result = await databaseRequest(`users?select=id,email,password_salt,password_hash&email=eq.${encodeURIComponent(email)}&limit=1`);
    const user = result.data?.[0];
    if (!user || !verifyPassword(password, user.password_salt, user.password_hash)) return json(res, 401, { error: 'Email or password is incorrect.' });
    setSessionCookie(res, createSession(user));
    return json(res, 200, { user: { id: user.id, email: user.email }, expiresAt: Date.now() + 8 * 60 * 60 * 1000 });
  } catch (error) {
    return handleError(res, error);
  }
}
