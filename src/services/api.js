const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'https://arz-yab.ir/api').replace(/\/$/, '');

export const TOKEN_KEY = 'midas_token';
export const USER_KEY = 'midas_user';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getStoredUser = () => { try { const raw = localStorage.getItem(USER_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; } };
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const setStoredUser = (user) => { if (user == null) localStorage.removeItem(USER_KEY); else localStorage.setItem(USER_KEY, JSON.stringify(user)); };
export const clearToken = () => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); };

let nativeRequestSequence = 0;
const nativePending = new Map();

function parsePayload(raw) {
  if (raw == null || raw === '') return null;
  try { return JSON.parse(raw); } catch { return raw; }
}

function makeHttpError(status, payload, debug) {
  const message = payload?.message || payload?.error || (typeof payload === 'string' && payload) || `خطای سرور (${status})`;
  const error = new Error(message);
  error.status = status;
  error.payload = payload;
  error.debug = debug;
  return error;
}

// Native transport avoids WebView CORS restrictions and returns the real HTTP status/body.
if (typeof window !== 'undefined' && !window.onNativeApiResult) {
  window.onNativeApiResult = (requestId, status, responseBody, networkError) => {
    const pending = nativePending.get(requestId);
    if (!pending) return;
    nativePending.delete(requestId);
    const payload = parsePayload(responseBody);
    const debug = {
      transport: 'Android native HTTP (CORS bypass)',
      method: pending.method,
      url: pending.url,
      status: Number(status) || 0,
      response: responseBody || '',
      networkError: networkError || ''
    };
    if (networkError || !status) {
      const error = new Error(`خطای ارتباط با سرور: ${networkError || 'پاسخی دریافت نشد'}`);
      error.status = 0;
      error.payload = payload;
      error.debug = debug;
      pending.reject(error);
      return;
    }
    if (status < 200 || status >= 300) {
      if (status === 401 && pending.auth) clearToken();
      pending.reject(makeHttpError(status, payload, debug));
      return;
    }
    pending.resolve(payload);
  };
}

function nativeRequest(url, method, body, auth) {
  return new Promise((resolve, reject) => {
    const requestId = `midas-api-${Date.now()}-${++nativeRequestSequence}`;
    const token = auth ? (getToken() || '') : '';
    const bodyText = body === undefined ? '' : JSON.stringify(body);
    nativePending.set(requestId, { resolve, reject, url, method, auth });
    try {
      window.AndroidApi.requestApi(requestId, url, method, bodyText, token);
    } catch (cause) {
      nativePending.delete(requestId);
      const error = new Error(`پل ارتباطی اندروید در دسترس نیست: ${cause?.message || cause}`);
      error.debug = { transport: 'Android native HTTP', method, url, status: 0, networkError: String(cause) };
      reject(error);
    }
  });
}

async function request(path, { method = 'GET', body, auth = true, params } = {}) {
  const url = new URL(path.startsWith('http') ? path : `${API_BASE_URL}${path}`);
  if (params) Object.entries(params).forEach(([k, v]) => v != null && v !== '' && url.searchParams.set(k, String(v)));
  const requestUrl = url.toString();

  // On the P3, use native HTTP so API calls do not depend on WebView CORS policy.
  if (typeof window !== 'undefined' && window.AndroidApi && typeof window.AndroidApi.requestApi === 'function') {
    return nativeRequest(requestUrl, method, body, auth);
  }

  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  let response;
  try {
    response = await fetch(requestUrl, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (cause) {
    const error = new Error(`خطای شبکه یا CORS: ${cause?.message || 'Failed to fetch'}`);
    error.status = 0;
    error.debug = { transport: 'WebView fetch', method, url: requestUrl, status: 0, networkError: String(cause), note: 'مرورگر ممکن است جزئیات CORS را مخفی کرده باشد.' };
    throw error;
  }
  const contentType = response.headers.get('content-type') || '';
  const raw = await response.text();
  const payload = contentType.includes('application/json') ? parsePayload(raw) : raw;
  const debug = { transport: 'WebView fetch', method, url: requestUrl, status: response.status, response: raw };
  if (!response.ok) {
    if (response.status === 401 && auth) clearToken();
    throw makeHttpError(response.status, payload, debug);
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
