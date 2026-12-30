import { buildItemsQueryString } from '../shared/pagination.js';

const TOKEN_KEY = 'catalog_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY);
}

/** Decode JWT payload (no verification — server verifies). */
export function decodeTokenPayload(token) {
  try {
    const base64 = token.split('.')[1];
    return JSON.parse(atob(base64.replace(/-/g, '+').replace(/_/g, '/')));
  } catch {
    return null;
  }
}

export class ApiClientError extends Error {
  constructor(status, code, message, issues = []) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.issues = issues;
  }
}

async function parseErrorResponse(res) {
  let payload = {};
  try { payload = await res.json(); } catch { /* non-JSON */ }
  return new ApiClientError(
    res.status,
    typeof payload.error === 'string' ? payload.error : 'REQUEST_FAILED',
    typeof payload.message === 'string' ? payload.message : `Request failed (${res.status})`,
    Array.isArray(payload.issues) ? payload.issues : [],
  );
}

function authFetch(input, init = {}) {
  const token = getStoredToken();
  if (!token) throw new Error('Please sign in to perform this action.');
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}

function maybeAuthFetch(input, init = {}) {
  const token = getStoredToken();
  if (!token) return fetch(input, init);
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  return fetch(input, { ...init, headers });
}

export async function loginRequest(uid, email, displayName) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid, email, displayName }),
  });
  if (!res.ok) throw await parseErrorResponse(res);
  return await res.json(); // { token }
}

export async function fetchItems(params) {
  const qs = buildItemsQueryString(params);
  const res = await maybeAuthFetch(`/api/items${qs}`);
  if (!res.ok) throw await parseErrorResponse(res);
  return await res.json();
}

export async function fetchItemById(id) {
  const res = await maybeAuthFetch(`/api/items/${id}`);
  if (!res.ok) throw await parseErrorResponse(res);
  const body = await res.json();
  return body.data;
}

export async function createItemRequest(input) {
  const res = await authFetch('/api/items', { method: 'POST', body: JSON.stringify(input) });
  if (!res.ok) throw await parseErrorResponse(res);
  const body = await res.json();
  return body.data;
}

export async function patchItemRequest(id, input) {
  const res = await authFetch(`/api/items/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
  if (!res.ok) throw await parseErrorResponse(res);
  const body = await res.json();
  return body.data;
}

export async function deleteItemRequest(id) {
  const res = await authFetch(`/api/items/${id}`, { method: 'DELETE' });
  if (!res.ok) throw await parseErrorResponse(res);
}

export async function fetchCategories() {
  const res = await fetch('/api/categories');
  if (!res.ok) throw await parseErrorResponse(res);
  const body = await res.json();
  return body.data;
}

export async function createCategoryRequest(input) {
  const res = await authFetch('/api/categories', { method: 'POST', body: JSON.stringify(input) });
  if (!res.ok) throw await parseErrorResponse(res);
  const body = await res.json();
  return body.data;
}

export async function deleteCategoryRequest(id) {
  const res = await authFetch(`/api/categories/${id}`, { method: 'DELETE' });
  if (!res.ok) throw await parseErrorResponse(res);
}

export async function fetchUserProfile() {
  const res = await authFetch('/api/me');
  if (!res.ok) throw await parseErrorResponse(res);
  return await res.json();
}
