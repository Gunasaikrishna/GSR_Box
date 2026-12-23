/**
 * GLOBAL HTTP SERVICES: every backend call in both apps goes through this file.
 *
 *   screen  ->  store/actions/<role>/*Actions  ->  services/<role>/*Services  ->  httpServices  ->  backend
 *
 *  - httpGet / httpPost             no token (OTP, login, register)
 *  - httpGetToken / httpPostToken / httpPutToken / httpPatchToken / httpDeleteToken
 *                                   add `Authorization: Bearer <access token>` from the Redux store
 *  - on 401 the access token is refreshed once with the long-lived refresh token and the call is
 *    retried, so users stay logged in until they log out or uninstall the app
 *  - every failure is an ApiError: statusCode (0 = no network / timeout) + the server's readable message
 */
import { API_TIMEOUT_MS, BASE_URL, STATIC_DATA } from '../constants/Config';
import { EP } from '../constants/ApiEndpoints';
import { store } from '../store';
import { logout, setTokens } from '../store/slices/authSlice';
import { RefreshDto } from '../types/api';
import { logApiError, logApiRequest, logApiResponse } from '../utilities/ApiLogger';
import { staticRequest } from '../../web/static/backend';

const fileName = 'httpServices(): ';

export class ApiError extends Error {
  constructor(public statusCode: number, message: string, public data?: unknown) {
    super(message);
    this.name = 'ApiError';
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type Query = Record<string, string | number | boolean | undefined | null>;

/** appends ?a=1&b=2 (empty values are skipped) */
export const withQuery = (url: string, query?: Query) => {
  if (!query) return url;
  const parts = Object.entries(query)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return parts.length ? `${url}?${parts.join('&')}` : url;
};

/** FastAPI errors: { detail: "text" } or { detail: [{ msg }] } */
const messageOf = (data: any, statusCode: number) => {
  const d = data?.detail;
  if (typeof d === 'string') return d;
  if (Array.isArray(d) && d[0]?.msg) return String(d[0].msg);
  if (statusCode >= 500) return 'Server error. Please try again in a moment.';
  return 'Something went wrong. Please try again.';
};

/** reads the body as text first, so an HTML / empty error page gives a clear message instead of a JSON crash */
const processResponse = async (response: Response): Promise<{ statusCode: number; data: unknown }> => {
  const statusCode = response.status;
  const rawBody = await response.text();
  if (!rawBody) return { statusCode, data: {} };
  try {
    return { statusCode, data: JSON.parse(rawBody) };
  } catch {
    throw new ApiError(
      statusCode,
      statusCode >= 500 ? 'Server error. Please try again in a moment.' : 'Unexpected response from the server.',
      `${fileName}processResponse(): expected JSON (HTTP ${statusCode}) from ${response.url}. Body: ${rawBody.slice(0, 300)}`,
    );
  }
};

async function send<T>(method: Method, url: string, body: unknown, token: string | null): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  const startedAt = Date.now();
  logApiRequest(method, url, body);
  try {
    // STATIC DATA MODE: no server call, the answer comes from the recorded sample data (src/web/static)
    if (STATIC_DATA) {
      const { statusCode, data } = staticRequest(method, url, body);
      if (statusCode < 200 || statusCode >= 300) throw new ApiError(statusCode, messageOf(data, statusCode), data);
      return data as T;
    }
    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers: {
          Accept: 'application/json',
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (e) {
      throw new ApiError(
        0,
        (e as Error)?.name === 'AbortError'
          ? 'The server is taking too long to respond. Please try again.'
          : 'Cannot reach AnniGo server. Check your internet connection.',
      );
    }
    const { statusCode, data } = await processResponse(response);
    logApiResponse(method, url, statusCode, startedAt);
    if (statusCode < 200 || statusCode >= 300) throw new ApiError(statusCode, messageOf(data, statusCode), data);
    return data as T;
  } catch (e) {
    const err = e instanceof ApiError ? e : new ApiError(0, 'Something went wrong. Please try again.', e);
    logApiError(method, url, err);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------- token refresh
let refreshing: Promise<boolean> | null = null;

/** one refresh at a time, shared by every request that got a 401 */
function refreshTokens(): Promise<boolean> {
  if (refreshing) return refreshing;
  const refreshToken = store.getState().auth.refreshToken;
  if (!refreshToken) return Promise.resolve(false);
  refreshing = send<RefreshDto>('POST', `${BASE_URL}${EP.auth.refresh}`, { refresh_token: refreshToken }, null)
    .then(t => {
      store.dispatch(setTokens({ token: t.access_token, refreshToken: t.refresh_token }));
      return true;
    })
    .catch(e => {
      // only a rejected refresh token logs out; a network error keeps the session
      if (e instanceof ApiError && e.statusCode === 401) store.dispatch(logout());
      return false;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function sendWithToken<T>(method: Method, url: string, body?: unknown): Promise<T> {
  try {
    return await send<T>(method, url, body, store.getState().auth.token);
  } catch (e) {
    if (e instanceof ApiError && e.statusCode === 401 && (await refreshTokens())) {
      return send<T>(method, url, body, store.getState().auth.token);
    }
    throw e;
  }
}

// ---------------------------------------------------------------- public API (used by service files only)
const Services = {
  /** GET without login */
  httpGet: <T>(url: string, query?: Query) => send<T>('GET', withQuery(url, query), undefined, null),
  /** POST without login (OTP, login, register) */
  httpPost: <T>(url: string, body: unknown) => send<T>('POST', url, body, null),

  httpGetToken: <T>(url: string, query?: Query) => sendWithToken<T>('GET', withQuery(url, query)),
  httpPostToken: <T>(url: string, body: unknown = {}, query?: Query) => sendWithToken<T>('POST', withQuery(url, query), body),
  httpPutToken: <T>(url: string, body: unknown) => sendWithToken<T>('PUT', url, body),
  httpPatchToken: <T>(url: string, body: unknown) => sendWithToken<T>('PATCH', url, body),
  httpDeleteToken: <T>(url: string) => sendWithToken<T>('DELETE', url),
};

export default Services;
