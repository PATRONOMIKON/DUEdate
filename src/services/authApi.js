let csrfToken = '';

async function readJson(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed. Please try again.');
  return data;
}

export async function refreshCsrfToken() {
  const response = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
  const data = await readJson(response);
  csrfToken = data.csrfToken;
  return csrfToken;
}

async function postAuth(path, payload = {}) {
  if (!csrfToken) await refreshCsrfToken();
  const response = await fetch(path, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
    body: JSON.stringify(payload),
  });
  return readJson(response);
}

export async function getCurrentUser() {
  const response = await fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' });
  const data = await readJson(response);
  if (!csrfToken) await refreshCsrfToken();
  return data;
}

export async function registerAccount(credentials) {
  return postAuth('/api/auth/register', credentials);
}

export async function loginAccount(credentials) {
  return postAuth('/api/auth/login', credentials);
}

export async function logoutAccount() {
  const result = await postAuth('/api/auth/logout');
  csrfToken = '';
  try { await refreshCsrfToken(); } catch { csrfToken = ''; }
  return result;
}
