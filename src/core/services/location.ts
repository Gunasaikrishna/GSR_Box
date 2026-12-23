/**
 * Device location (@react-native-community/geolocation) with a safe fallback:
 * if GPS is off or permission is denied we use the centre of the chosen area, so registration,
 * addresses and "nearby" never get stuck.
 */
import Geolocation from '@react-native-community/geolocation';
import { PermissionsAndroid, Platform } from 'react-native';
import { LatLng } from '../types/api';

export type { LatLng };

/** Hyderabad localities used in the app's area pickers */
export const AREA_COORDS: Record<string, LatLng> = {
  Madhapur: { lat: 17.4483, lng: 78.3915 },
  Kondapur: { lat: 17.4617, lng: 78.3639 },
  'Hitech City': { lat: 17.4474, lng: 78.3762 },
  Gachibowli: { lat: 17.4401, lng: 78.3489 },
  Ameerpet: { lat: 17.4375, lng: 78.4482 },
  Kukatpally: { lat: 17.4849, lng: 78.4138 },
  'Banjara Hills': { lat: 17.4126, lng: 78.4482 },
  'Jubilee Hills': { lat: 17.4295, lng: 78.4128 },
  Secunderabad: { lat: 17.4399, lng: 78.4983 },
  Somajiguda: { lat: 17.4239, lng: 78.4612 },
};
export const CITY_CENTRE: LatLng = { lat: 17.4239, lng: 78.4612 };

export const coordsForArea = (area?: string): LatLng => {
  if (!area) return CITY_CENTRE;
  const key = Object.keys(AREA_COORDS).find(k => k.toLowerCase() === area.trim().toLowerCase());
  return key ? AREA_COORDS[key] : CITY_CENTRE;
};

let asked = false;
let granted = Platform.OS !== 'android';

export async function ensureLocationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  if (granted) return true;
  try {
    const already = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
    if (already) return (granted = true);
    if (asked) return false; // don't nag on every call
    asked = true;
    const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION, {
      title: 'Allow location',
      message: 'AnniGo uses your location to find nearby stores and to show your live position on deliveries.',
      buttonPositive: 'Allow',
      buttonNegative: 'Not now',
    });
    granted = r === PermissionsAndroid.RESULTS.GRANTED;
    return granted;
  } catch {
    return false;
  }
}

/** current position, or null if unavailable within `timeoutMs` */
export async function getCurrentPosition(timeoutMs = 8000): Promise<LatLng | null> {
  if (!(await ensureLocationPermission())) return null;
  return new Promise(resolve => {
    let done = false;
    const finish = (v: LatLng | null) => {
      if (!done) {
        done = true;
        resolve(v);
      }
    };
    const t = setTimeout(() => finish(null), timeoutMs + 500);
    try {
      Geolocation.getCurrentPosition(
        p => {
          clearTimeout(t);
          finish({ lat: p.coords.latitude, lng: p.coords.longitude });
        },
        () => {
          clearTimeout(t);
          finish(null);
        },
        { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 15000 },
      );
    } catch {
      clearTimeout(t);
      finish(null);
    }
  });
}
