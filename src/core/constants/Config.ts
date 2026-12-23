/**
 * App configuration: backend address, timeouts, refresh intervals.
 *
 * DEBUG builds use http://localhost:8000. Forward the port to the phone / emulator once per connection
 * (`npm run android` / `npm run android:partner` do it for you):   adb reverse tcp:8000 tcp:8000
 *
 * RELEASE builds (APKs you share) cannot use adb, so they use RELEASE_SERVER. Put your computer's Wi-Fi IP
 * there for testing (check with: ipconfig getifaddr en0) and your real https domain for production.
 */
const DEBUG_SERVER = 'http://localhost:8000';
const RELEASE_SERVER = 'http://192.168.0.108:8000'; // TODO: https://api.your-domain.in before go-live

// WEB: set VITE_API_URL in .env (e.g. https://api.annigo.in for production). Falls back to the mobile defaults.
export const SERVER_URL: string = (import.meta as any).env?.VITE_API_URL || (__DEV__ ? DEBUG_SERVER : RELEASE_SERVER);

/**
 * STATIC DATA MODE (website demo without a backend): VITE_STATIC_DATA=true in .env.
 * Every API call is answered from src/web/static (recorded sample data) instead of the server,
 * the sign-in page is skipped and the website opens on the customer screens.
 * Set it to false to use the real APIs again (all API code is unchanged).
 */
export const STATIC_DATA: boolean = (import.meta as any).env?.VITE_STATIC_DATA === 'true';

/** every service builds its URL as `${BASE_URL}${EP.<role>.<name>}` */
export const BASE_URL = `${SERVER_URL}/api/v1`;
export const WS_URL = `${BASE_URL.replace(/^http/, 'ws')}/ws`;

/** request timeout (ms) */
export const API_TIMEOUT_MS = 15000;

/** how often screens refresh when the WebSocket is not connected (ms) */
export const POLL_MS = { customer: 12000, vendor: 8000, rider: 6000, admin: 15000 } as const;

/** rider GPS upload interval while online (ms) */
export const LOCATION_PUSH_MS = 10000;

/** fallback length of a delivery request popup when the server sends no expiry (ms) */
export const OFFER_TIMEOUT_MS = 30000;
