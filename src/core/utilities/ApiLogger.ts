/**
 * API logging for debug builds (Metro console). Never logs in release builds.
 * Passwords, OTPs and tokens are masked before printing.
 */
const fileName = 'ApiLogger(): ';
const SECRET_KEYS = /password|otp|token|signature|aadhaar|account_number/i;

export const isApiLoggingEnabled = (): boolean => __DEV__;

const mask = (body: unknown): unknown => {
  if (!body || typeof body !== 'object') return body;
  if (Array.isArray(body)) return body.map(mask);
  return Object.fromEntries(
    Object.entries(body as Record<string, unknown>).map(([k, v]) => [k, SECRET_KEYS.test(k) ? '***' : mask(v)]),
  );
};

export function logApiRequest(method: string, url: string, body?: unknown) {
  if (!isApiLoggingEnabled()) return;
  console.log(`${fileName}--> ${method} ${url}`, body !== undefined ? mask(body) : '');
}

export function logApiResponse(method: string, url: string, statusCode: number, startedAt: number) {
  if (!isApiLoggingEnabled()) return;
  console.log(`${fileName}<-- ${statusCode} ${method} ${url} (${Date.now() - startedAt} ms)`);
}

export function logApiError(method: string, url: string, error: { statusCode: number; message: string }) {
  if (!isApiLoggingEnabled()) return;
  console.warn(`${fileName}xx ${error.statusCode} ${method} ${url}: ${error.message}`);
}
