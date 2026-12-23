/** Browser stand-in for @react-native-community/geolocation: the browser's navigator.geolocation. */
type Ok = (p: GeolocationPosition) => void;
type Fail = (e: GeolocationPositionError | { code: number; message: string }) => void;

const Geolocation = {
  getCurrentPosition(ok: Ok, fail?: Fail, opts?: PositionOptions) {
    if (!('geolocation' in navigator)) {
      fail?.({ code: 2, message: 'Location is not available in this browser' });
      return;
    }
    navigator.geolocation.getCurrentPosition(ok, e => fail?.(e), opts);
  },
  watchPosition(ok: Ok, fail?: Fail, opts?: PositionOptions) {
    return navigator.geolocation?.watchPosition(ok, e => fail?.(e), opts) ?? -1;
  },
  clearWatch(id: number) {
    navigator.geolocation?.clearWatch(id);
  },
};

export default Geolocation;
