const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'https://arz-yab.ir/api').replace(/\/$/, '');

export const TOKEN_KEY = 'midas_token';
export const USER_KEY = 'midas_user';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getStoredUser = () => { try { const raw = localStorage.getItem(USER_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; } };
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const setStoredUser = (user) => { if (user == null) localStorage.removeItem(USER_KEY); else localStorage.setItem(USER_KEY, JSON.stringify(user)); };
export const clearToken = () => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); };

async function request(path, { method = 'GET', body, auth = true, params } = {}) {
  let url = new URL(`${API_BASE_URL}${path}`);
  if (path == 'https://call3.tgju.org/ajax.json?rev=xXOulHQP030MLJrzVjlSLJnYNkGiXyf9jxKNBPLKwiD5Nx5p8YhtIdXJJM7A') {
    url = new URL(`${path}`)
  }
  
  if (params) Object.entries(params).forEach(([k, v]) => v != null && v !== '' && url.searchParams.set(k, String(v)));
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(url.toString(), { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : await response.text();
  if (!response.ok) {
    if (response.status === 401 && auth) clearToken();
    const message = payload?.message || payload?.error || (typeof payload === 'string' && payload) || `خطای سرور (${response.status})`;
    const error = new Error(message); error.status = response.status; error.payload = payload; throw error;
  }
  return payload;
}

export const authApi = {
  login: (phone) => request('/auth/request-otp', { method: 'POST', auth: false, body: { phone } }),
  verify: (phone, otp) => request('/auth/verify-otp', { method: 'POST', auth: false, body: { phone, otp } }),
  me: () => request('/auth/me'),
  logout: () => request('/auth/logout', { method: 'POST' }),
  
};
export const terminalApi = {
  transactions: (from_date, to_date, page_size = 100) => request('/terminals/sales', { params: { from_date, to_date, page_size } }),
  balance: () => request('/terminals/balance'),
  goldprice: () => request('https://call3.tgju.org/ajax.json?rev=xXOulHQP030MLJrzVjlSLJnYNkGiXyf9jxKNBPLKwiD5Nx5p8YhtIdXJJM7A', { method: 'GET', auth: false }),
};
export { API_BASE_URL };
