import { clearSessionCookie, json, setSecurityHeaders, verifyCsrf } from '../../lib/auth.js';

export default function handler(req, res) {
  setSecurityHeaders(res);
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  if (!verifyCsrf(req)) return json(res, 403, { error: 'Security check failed. Refresh the page and try again.' });
  clearSessionCookie(res);
  return json(res, 200, { success: true });
}
