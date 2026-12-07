const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'praticario_demo_token';

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(value) {
  if (value) sessionStorage.setItem(TOKEN_KEY, value);
  else sessionStorage.removeItem(TOKEN_KEY);
}

export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error('Não foi possível conectar ao Praticário. Verifique a conexão e tente novamente.');
  }
  if (!response.ok) {
    let message = 'Não foi possível concluir esta operação.';
    const type = response.headers.get('content-type') || '';
    if (type.includes('application/json')) {
      const result = await response.json().catch(() => ({}));
      message = result.error || message;
    } else {
      message = await response.text().catch(() => message) || message;
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  if (response.headers.get('content-type')?.includes('text/csv')) return response.blob();
  if (response.headers.get('content-disposition')?.includes('attachment')) return response.blob();
  return response.json();
}

export function encodeQuery(values) {
  const query = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, value);
  });
  return query.toString();
}
