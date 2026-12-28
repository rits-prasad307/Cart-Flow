import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

function getCookie(name) {
  const match = document.cookie.match(new RegExp(`(^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[2]) : null;
}

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

let csrfBootstrapPromise = null;

export async function ensureCsrfToken() {
  const existing = getCookie('cf_csrf');
  if (existing) return existing;

  if (!csrfBootstrapPromise) {
    csrfBootstrapPromise = axios
      .get(`${baseURL}/auth/csrf`, { withCredentials: true })
      .then((res) => res.data?.data?.csrfToken || getCookie('cf_csrf'))
      .finally(() => {
        csrfBootstrapPromise = null;
      });
  }
  return csrfBootstrapPromise;
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    let token = getCookie('cf_csrf');
    if (!token) {
      token = await ensureCsrfToken();
    }
    if (token) {
      config.headers['X-CSRF-Token'] = token;
    }
  }
  return config;
});

let unauthorizedHandler = null;
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const status = err?.response?.status;
    const code = err?.response?.data?.error?.code;

    // Auto-retry once if CSRF cookie rotated/missing
    if (status === 403 && code === 'CSRF_INVALID' && !err.config._csrfRetried) {
      err.config._csrfRetried = true;
      const freshToken = await ensureCsrfToken();
      if (freshToken) {
        err.config.headers['X-CSRF-Token'] = freshToken;
        return api(err.config);
      }
    }

    if (
      status === 401 &&
      unauthorizedHandler &&
      !err.config?.url?.includes('/auth/me') &&
      !err.config?.url?.includes('/auth/login')
    ) {
      unauthorizedHandler();
    }

    return Promise.reject(err);
  }
);
