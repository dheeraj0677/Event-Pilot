import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[2]) : null;
}

let csrfPromise: Promise<string | null> | null = null;

export async function ensureCsrfToken(): Promise<string | null> {
  const existing = readCookie('ep_csrf');
  if (existing) return existing;
  if (!csrfPromise) {
    csrfPromise = api
      .get('/auth/csrf')
      .then((res) => res.data?.data?.csrfToken || readCookie('ep_csrf'))
      .catch(() => null)
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
}

api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const method = (config.method || 'get').toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const token = readCookie('ep_csrf') || (await ensureCsrfToken());
    if (token) {
      config.headers.set('X-CSRF-Token', token);
    }
  }
  return config;
});

let isRefreshing = false;
let pendingQueue: Array<{ resolve: () => void; reject: (err: unknown) => void }> = [];

function flushQueue(err: unknown) {
  pendingQueue.forEach((p) => (err ? p.reject(err) : p.resolve()));
  pendingQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ error?: { code?: string; message?: string } }>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const code = error.response?.data?.error?.code;

    if (
      error.response?.status === 401 &&
      code === 'TOKEN_EXPIRED' &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/auth/login')
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({
            resolve: () => resolve(api(originalRequest)),
            reject,
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await api.post('/auth/refresh');
        flushQueue(null);
        return api(originalRequest);
      } catch (refreshErr) {
        flushQueue(refreshErr);
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as {
      error?: { message?: string; details?: { fieldErrors?: Record<string, string[]> } };
    };
    if (data?.error?.details?.fieldErrors) {
      const first = Object.entries(data.error.details.fieldErrors).find(([, msgs]) => msgs?.length);
      if (first) return `${first[0]}: ${first[1][0]}`;
    }
    if (data?.error?.message) return data.error.message;

    // Friendly message when the backend API is offline or Vite proxy returns an empty 5xx error
    const status = err.response?.status;
    if (!err.response || err.code === 'ECONNABORTED' || err.code === 'ERR_NETWORK') {
      return 'Cannot reach the EventPilot API server. Make sure the backend is running on port 5000 and MongoDB is connected.';
    }
    if (status && [500, 502, 503, 504].includes(status) && !data?.error) {
      return 'The backend API server is currently unavailable (port 5000). Connect MongoDB in server/.env and start the server to continue.';
    }

    if (err.message) return err.message;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export async function downloadProtectedCsv(url: string, fallbackName: string): Promise<void> {
  const res = await api.get(url, { responseType: 'blob' });
  const disposition = res.headers['content-disposition'] as string | undefined;
  let filename = fallbackName;
  if (disposition) {
    const match = disposition.match(/filename="?([^"]+)"?/);
    if (match?.[1]) filename = match[1];
  }
  const blobUrl = URL.createObjectURL(res.data as Blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(blobUrl);
}
