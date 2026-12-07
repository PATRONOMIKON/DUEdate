import { getSessionClaims, issueCsrfCookie, json, parseCookies, setSecurityHeaders } from '../../lib/auth.js';

export default function handler(req, res) {
  setSecurityHeaders(res);
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed.' });
  if (!parseCookies(req).duedate_csrf) issueCsrfCookie(res);
  const session = getSessionClaims(req);
  const user = session ? { id: session.sub, email: session.email } : null;
  return json(res, 200, { user, expiresAt: session ? session.exp * 1000 : null });
}
