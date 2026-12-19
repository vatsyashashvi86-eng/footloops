const BASE = ''; // the API is served by the same server as the website
const TOKEN_KEY = 'footloop_token';

export const tokenStore = {
  get: () => {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set: (t) => {
    try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
  },
};

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Small fetch wrapper: adds the JSON headers + login token and turns errors into ApiError
export async function api(path, { method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  // Preview build: the whole server runs inside the browser (see client/preview/)
  if (typeof window !== 'undefined' && window.__footloopApi) {
    const r = await window.__footloopApi(path, { method, body, token });
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    if (r.status >= 400) {
      if (r.status === 401 && token) {
        tokenStore.set(null);
        window.dispatchEvent(new Event('footloop:logout'));
      }
      throw new ApiError(r.status, r.data.message || `Request failed (${r.status})`);
    }
    return r.data;
  }

  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(0, 'Cannot reach the server. It may be waking up, please try again in a few seconds.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) {
      tokenStore.set(null);
      window.dispatchEvent(new Event('footloop:logout'));
    }
    throw new ApiError(res.status, data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const qs = (obj) => {
  const p = new URLSearchParams();
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)) p.set(k, Array.isArray(v) ? v.join(',') : v);
  });
  const s = p.toString();
  return s ? `?${s}` : '';
};
