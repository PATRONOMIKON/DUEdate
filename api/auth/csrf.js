import { issueCsrfCookie, json, setSecurityHeaders } from '../../lib/auth.js';

export default function handler(req, res) {
  setSecurityHeaders(res);
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed.' });
  const csrfToken = issueCsrfCookie(res);
  return json(res, 200, { csrfToken });
}
