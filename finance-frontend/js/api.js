// js/api.js
// ---------------------------------------------------------------------------
// Centralised API client.  Every HTTP request in the app goes through here.
// Automatically attaches the JWT Bearer token, handles 401 redirects, and
// normalises error responses into a consistent shape.
// ---------------------------------------------------------------------------

const API_BASE = 'http://localhost:3000/api';

// ── Token helpers ────────────────────────────────────────────────────────────
const Auth = {
  getToken:   ()        => localStorage.getItem('finance_token'),
  setToken:   (t)       => localStorage.setItem('finance_token', t),
  removeToken:()        => localStorage.removeItem('finance_token'),
  getUser:    ()        => { try { return JSON.parse(localStorage.getItem('finance_user')); } catch { return null; } },
  setUser:    (u)       => localStorage.setItem('finance_user', JSON.stringify(u)),
  removeUser: ()        => localStorage.removeItem('finance_user'),
  isLoggedIn: ()        => !!localStorage.getItem('finance_token'),
  logout:     ()        => {
    localStorage.removeItem('finance_token');
    localStorage.removeItem('finance_user');
    window.location.href = '/index.html';
  },
};

// ── Core fetch wrapper ───────────────────────────────────────────────────────
async function apiFetch(path, options = {}) {
  const token = Auth.getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  // Token expired or invalid → redirect to login
  if (response.status === 401) {
    Auth.logout();
    return;
  }

  const data = await response.json();

  if (!response.ok) {
    // Throw a rich error object so callers can inspect field-level errors
    const err = new Error(data.message || 'Request failed');
    err.status = response.status;
    err.errors = data.errors || [];
    throw err;
  }

  return data;
}

// ── Convenience methods ──────────────────────────────────────────────────────
const api = {
  get:    (path)         => apiFetch(path),
  post:   (path, body)   => apiFetch(path, { method: 'POST',   body: JSON.stringify(body) }),
  patch:  (path, body)   => apiFetch(path, { method: 'PATCH',  body: JSON.stringify(body) }),
  delete: (path)         => apiFetch(path, { method: 'DELETE' }),
};

// ─── Route guard ─────────────────────────────────────────────────────────────
// Call at the top of every protected page. Redirects to login if not authed.
function requireAuth() {
  if (!Auth.isLoggedIn()) {
    window.location.href = '/index.html';
    return null;
  }
  return Auth.getUser();
}

// Redirect to dashboard if already logged in (for login page)
function redirectIfAuthed() {
  if (Auth.isLoggedIn()) {
    window.location.href = '/dashboard.html';
  }
}
