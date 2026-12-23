/** AUTH ACTIONS: customer OTP login, partner logins, registration, logout. */
import { BASE_URL } from '../../../constants/Config';
import {
  AdminLogin, DeliveryLogin, DeliveryRegister, SendOtp, VendorLogin, VendorRegister, VerifyOtp,
} from '../../../services/auth/AuthServices';
import { ApiError } from '../../../services/httpServices';
import { coordsForArea } from '../../../services/location';
import { mapRiderAccount, mapVendorAccount } from '../../../services/mappers';
import { AuthUser } from '../../../types';
import { RiderSignup, VendorSignup } from '../../../types/api';
import { AppThunk } from '../../index';
import { loginSuccess, logout } from '../../slices/authSlice';
import { upsertRiders, upsertStores, upsertVendors } from '../../slices/partnersSlice';
import { SaveCustomerProfileAction, SyncCustomerProfileAction } from '../customer/CustomerActions';
import { act, alertError, statusOf, Thunk } from '../helpers';

export interface OtpSession {
  token: string;
  refreshToken: string;
  user: AuthUser;
}

// ---------------------------------------------------------------- customer
export const SendOtpAction = (phone: string): Thunk<{ devOtp?: string } | undefined> => async () =>
  act(async () => {
    const r = await SendOtp(BASE_URL, phone);
    return { devOtp: r.dev_otp };
  }, 'Could not send OTP');

/**
 * Existing users are logged in right away ('ok'). First-time users get their session back ('new') so the
 * screen can ask their name first, then call CompleteSignupAction(). undefined = wrong / expired OTP.
 */
export const VerifyOtpAction = (
  phone: string,
  otp: string,
): Thunk<{ status: 'new' | 'ok'; session: OtpSession } | undefined> => async dispatch => {
  try {
    const t = await VerifyOtp(BASE_URL, phone, otp);
    const p = t.profile;
    if (!p) throw new Error('Login failed. Please try again.');
    const session: OtpSession = {
      token: t.access_token,
      refreshToken: t.refresh_token,
      user: {
        id: String(p.id), serverId: p.id, name: p.name ?? '', phone: p.phone, email: p.email ?? undefined,
        role: 'customer', addresses: [],
      },
    };
    if (p.is_new_user || !p.name) return { status: 'new', session };
    dispatch(loginSuccess(session));
    dispatch(SyncCustomerProfileAction());
    return { status: 'ok', session };
  } catch (e) {
    // a wrong OTP is shown under the OTP boxes by the screen; network / server problems get an alert
    if (!(e instanceof ApiError) || e.statusCode === 0 || e.statusCode >= 500) alertError(e, 'Verification failed');
    return undefined;
  }
};

/** first login: save the name, then enter the app */
export const CompleteSignupAction = (session: OtpSession, name: string): Thunk<void> => async dispatch => {
  dispatch(loginSuccess({ ...session, user: { ...session.user, name } }));
  await dispatch(SaveCustomerProfileAction(name));
  dispatch(SyncCustomerProfileAction());
};

// ---------------------------------------------------------------- partner app
type PartnerRole = 'vendor' | 'rider' | 'admin';

const blockedMessage = (status: string, reason: string | null) =>
  status === 'rejected'
    ? `Your registration was not approved${reason ? `: ${reason}` : ''}. Please contact AnniGo support.`
    : 'Your account is blocked. Please contact AnniGo support.';

/** vendor / rider / admin login. Resolves to the account status ('approved' | 'pending') */
export const PartnerLoginAction = (role: PartnerRole, id: string, password: string): Thunk<string | undefined> =>
  async dispatch =>
    act(async () => {
      const username = id.trim();
      if (role === 'admin') {
        const t = await AdminLogin(BASE_URL, username, password);
        dispatch(loginSuccess({
          token: t.access_token,
          refreshToken: t.refresh_token,
          user: { id: 'ADMIN', serverId: t.profile?.id, name: t.profile?.full_name ?? 'AnniGo Admin', role: 'admin', email: t.profile?.email },
        }));
        return 'approved';
      }

      if (role === 'vendor') {
        const t = await VendorLogin(BASE_URL, username, password);
        const p = t.profile;
        if (!p) throw new Error('Login failed. Please try again.');
        const status = statusOf(p.status) ?? 'pending';
        if (status === 'blocked') throw new Error(blockedMessage(p.status, p.status_reason));
        const { vendor, store } = mapVendorAccount(p);
        dispatch(upsertVendors([vendor]));
        dispatch(upsertStores([store]));
        dispatch(loginSuccess({
          token: t.access_token,
          refreshToken: t.refresh_token,
          user: { id: p.username, serverId: p.id, name: p.owner_name, role: 'vendor', storeId: String(p.id), phone: vendor.phoneMasked, status },
        }));
        return status;
      }

      const t = await DeliveryLogin(BASE_URL, username, password);
      const p = t.profile;
      if (!p) throw new Error('Login failed. Please try again.');
      const status = statusOf(p.status) ?? 'pending';
      if (status === 'blocked') throw new Error(blockedMessage(p.status, p.status_reason));
      const rider = mapRiderAccount(p);
      dispatch(upsertRiders([rider]));
      dispatch(loginSuccess({
        token: t.access_token,
        refreshToken: t.refresh_token,
        user: { id: p.username, serverId: p.id, name: p.full_name, role: 'rider', phone: rider.phoneMasked, status },
      }));
      return status;
    }, 'Login failed');

/** returns the new Vendor ID (e.g. VEN1007) */
export const RegisterVendorAction = (f: VendorSignup): Thunk<string | undefined> => async () =>
  act(async () => {
    const t = await VendorRegister(BASE_URL, f, coordsForArea(f.area));
    return t.profile?.username ?? '';
  }, 'Registration failed');

/** returns the new Rider ID (e.g. RID2004) */
export const RegisterRiderAction = (f: RiderSignup): Thunk<string | undefined> => async () =>
  act(async () => {
    const t = await DeliveryRegister(BASE_URL, f, coordsForArea(f.area));
    return t.profile?.username ?? '';
  }, 'Registration failed');

export const SignOutAction = (): AppThunk => dispatch => {
  dispatch(logout());
};
