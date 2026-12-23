/**
 * Browser stand-ins for the few react-native APIs used by the shared AnniGo code in src/core
 * (copied unchanged from the mobile app). vite.config.js points `react-native` here.
 *   Alert        -> the web dialog host (src/web/ui/Dialogs.jsx), falls back to window.alert/confirm
 *   AppState     -> page visibility (tab shown / hidden)
 *   Platform     -> OS 'web'
 */
export type AlertButton = { text?: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };
type AlertRequest = { title: string; message?: string; buttons?: AlertButton[] };
type AlertListener = (r: AlertRequest) => void;

let listener: AlertListener | null = null;

export const Alert = {
  alert(title: string, message?: string, buttons?: AlertButton[]) {
    const req = { title, message, buttons };
    if (listener) return listener(req);
    // no dialog host mounted yet: use the browser's own dialogs
    if (buttons && buttons.length > 1) {
      const ok = window.confirm(`${title}\n\n${message ?? ''}`);
      const pick = ok ? buttons.find(b => b.style !== 'cancel') : buttons.find(b => b.style === 'cancel');
      pick?.onPress?.();
    } else {
      window.alert(`${title}${message ? `\n\n${message}` : ''}`);
      buttons?.[0]?.onPress?.();
    }
  },
  /** used by the web dialog host */
  _setListener(fn: AlertListener | null) {
    listener = fn;
  },
};

type AppStateStatus = 'active' | 'background';
export const AppState = {
  get currentState(): AppStateStatus {
    return document.hidden ? 'background' : 'active';
  },
  addEventListener(_type: 'change', cb: (s: AppStateStatus) => void) {
    const fn = () => cb(document.hidden ? 'background' : 'active');
    document.addEventListener('visibilitychange', fn);
    window.addEventListener('focus', fn);
    return {
      remove() {
        document.removeEventListener('visibilitychange', fn);
        window.removeEventListener('focus', fn);
      },
    };
  },
};

export const Platform = {
  OS: 'web' as string,
  select<T>(o: { web?: T; default?: T; [k: string]: T | undefined }): T | undefined {
    return o.web ?? o.default;
  },
};

/** only used on Android; on the web the browser asks for location itself */
export const PermissionsAndroid = {
  PERMISSIONS: { ACCESS_FINE_LOCATION: 'location' },
  RESULTS: { GRANTED: 'granted', DENIED: 'denied' },
  check: async () => true,
  request: async () => 'granted',
};
